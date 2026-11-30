import { store } from "./injecting.jsx";
import { saveTemplates } from "./reducers/commitConfigs.js";

class CommitTemplate {
    constructor({
        name,
        typeOfChange,
        scope,
        scopeVars,
        subject,
        subjectVars,
        ...optArgs
    }) {
        this.name = String(name);
        this.typeOfChange = Object.values(typesOfChange).includes(typeOfChange)
            ? typeOfChange
            : typesOfChange.feat;
        this.scope = String(scope);
        this.scopeVars = Array.isArray(scopeVars) ? scopeVars : [];
        this.subject = typeof subject === "undefined"
            ? this.typeOfChange.defaultSubject
            : String(subject);
        this.subjectVars = Array.isArray(subjectVars) ? subjectVars : [];

        Object.keys(varTypes).forEach((type) => {
            if (this.hasVarOfType(type)) varTypes[type].onConstruct?.(this, optArgs);
        });
    }
    static deserialize(value) {
        return new CommitTemplate({
            ...value,
            typeOfChange: typesOfChange[value.typeOfChange] ?? typesOfChange.feat,
        });
    }
    serialize() {
        const serialized = {
            name: this.name,
            typeOfChange: this.typeOfChange.enum,
            scope: this.scope,
            scopeVars: this.scopeVars,
            subject: this.subject,
            subjectVars: this.subjectVars,
        };
        Object.keys(varTypes).forEach((type) => {
            if (this.hasVarOfType(type)) varTypes[type].onSerialize?.(this, serialized);
        });
        return serialized;
    }
    filledScope(isPullRequest, optInfo) {
        let i = -1;
        return this.scope.replaceAll("$", () => {
            i++;
            return varTypes[this.scopeVars[i].type].fill?.({
                var_: this.scopeVars[i],
                template: this,
                isPullRequest,
                ...optInfo,
            }) || "";
        });
    }
    filledSubject(isPullRequest, optInfo) {
        let i = -1;
        return this.subject.replaceAll("$", () => {
            i++;
            return varTypes[this.subjectVars[i].type].fill?.({
                var_: this.subjectVars[i],
                template: this,
                isPullRequest,
                ...optInfo,
            }) || "";
        });
    }
    commitMsg(isPullRequest, optInfo) {
        const filledScope = this.filledScope(isPullRequest, optInfo);
        return `${this.typeOfChange.enum}${filledScope ? `(${filledScope})` : ""}: ${this.filledSubject(isPullRequest, optInfo)}`;
    }
    hasScopeVarOfType(type) {
        return this.scopeVars.some((var_) => var_.type === type);
    }
    hasVarOfType(type) {
        return [...this.scopeVars, ...this.subjectVars].some((var_) => var_.type === type);
    }
}

class TypeOfChange {
    constructor(enum_, name, desc, defaultSubject) {
        this.enum = String(enum_);
        this.name = String(name);
        this.desc = String(desc);
        this.defaultSubject = String(defaultSubject);
    }
}

const renamingVisual = (oldPath, newPath) => {
    const oldPathArr = oldPath.split("/");
    const newPathArr = newPath.split("/");
    if (oldPath === newPath) return newPathArr[newPathArr.length - 1];
    if (oldPathArr.length === 1 || newPathArr.length === 1) {
        return `${oldPath} => ${newPath}`;
    }
    let difI =
        newPathArr.length > oldPathArr.length
            ? oldPathArr.length - 1
            : newPathArr.findIndex((dir, i) => oldPathArr[i] !== dir);
    if (difI === -1) difI = newPathArr.length - 1;
    if (difI === 0) {
        return `${oldPathArr.toSpliced(0, difI).join("/")} => ${newPathArr.toSpliced(0, difI).join("/")}`;
    }
    return `.../${oldPathArr.toSpliced(0, difI).join("/")} => .../${newPathArr.toSpliced(0, difI).join("/")}`;
};

const defaultCommitName = (isPullRequest, props) => {
    if (isPullRequest) {
        if (
            props.pullRequest.headRefName.startsWith("dependabot") &&
            /[Bb]ump \S+ from `[a-z0-9]{7}` to `[a-z0-9]{7}`$/.test(
                props.mergeRequirements.commitMessageBody,
            )
        ) {
            const [_, module, from, to] =
                props.mergeRequirements.commitMessageBody.match(
                    /[Bb]ump (\S+) from `([a-z0-9]{7})` to `([a-z0-9]{7})`$/,
                );
            return `${module}: 📦 Bump from ${from} to ${to}`;
        }
        const prNum = props.mergeRequirements.commitMessageHeadline.match(
            /^Merge pull request #(\d+) from .+$/,
        )[1];
        return `⤴ Merge PR #${prNum} from ${props.pullRequest.headRepository.ownerLogin}/${props.pullRequest.headRefName}`;
    } else {
        if (props.isDelete) {
            const fileName = props.placeholderMessage.match(/^Delete (.+)$/)[1];
            return `${fileName}: 🗑 Delete`;
        }
        if (props.isNewFile) {
            const pathArr = props.fileName.split("/");
            const fileName = pathArr[pathArr.length - 1];
            return `${fileName}: ➕ Create`;
        }
        if (props.contentChanged) {
            return `${renamingVisual(props.oldPath, props.fileName)}: ⬆ Update`;
        }
        if (props.fileName !== props.oldPath) {
            return renamingVisual(props.oldPath, props.fileName);
        }
        return props.message;
    }
};

const typesOfChange = {
    feat: new TypeOfChange("feat", "✨ Features", "A new feature(s)", "Add "),
    fix: new TypeOfChange("fix", "🐛 Bugs", "A bug fix", "Bug fix"),
    style: new TypeOfChange(
        "style",
        "💎 Styles",
        "Changes that do not affect the meaning of the code (white-space, formatting, missing semi-colons, etc)",
        "Format code",
    ),
    docs: new TypeOfChange(
        "docs",
        "📚 Docs",
        "Documentation only changes",
        "Update documentation",
    ),
    perf: new TypeOfChange(
        "perf",
        "🚀 Perfomance",
        "A change that improves performance",
        "Improve perfomance",
    ),
    test: new TypeOfChange(
        "test",
        "🧪 Test",
        "Adding missing tests or correcting existing tests",
        "Add test",
    ),
    refactor: new TypeOfChange(
        "refactor",
        "📦 Refactor",
        "A code change that neither fixes a bug nor adds a feature",
        "Refactor code",
    ),
    build: new TypeOfChange(
        "build",
        "🛠 Builds",
        "Changes that affect the build system or external dependencies",
        "Update external dependencies",
    ),
    ci: new TypeOfChange(
        "ci",
        "⚙️ CI",
        "Changes to CI configuration files and scripts",
        "CI changes",
    ),
    chore: new TypeOfChange(
        "chore",
        "♻️ Chores",
        "Other changes that don't modify src or test files",
        "Change ",
    ),
    revert: new TypeOfChange(
        "revert",
        "↩ Revert",
        "Reverts a previous commit(s)",
        "Revert change",
    ),
};

const varTypes = {
    text: {
        fill: ({ var_ }) => var_.text,
        onCreateVar: (titleStart, varProps) => {
            varProps.text = prompt(`${titleStart} (text): Text`) || "";
        },
    },
    file: {
        fill: ({ isPullRequest, file }) => isPullRequest ? "" : file,
    },
    prNum: {
        fill: ({ isPullRequest, prNum }) => isPullRequest ? prNum : "",
    },
    prHead: {
        fill: ({ isPullRequest, prHead }) => isPullRequest ? prHead : "",
    },
    counter: {
        fill: ({ template }) => String(template.$counter || 0),
        onConstruct: (template, optArgs) => {
            template.$counter = parseInt(optArgs?.$counter) || 0;
        },
        onSerialize: (template, serialized) => {
            if (template.$counter) serialized.$counter = template.$counter;
        },
        onUsingState: (template, state) => (state.counter = template.$counter),
        handleClick: (template, setState) => {
            template.$counter++;
            setState((state) => ({ ...state, counter: template.$counter }));
        },
        subbutton: {
            handleClick: (template, setState) => (event) => {
                event.stopPropagation();
                template.$counter = 0;
                store.dispatch(saveTemplates());
                setState((state) => ({ ...state, counter: 0 }));
            },
            title: "Reset counter on this template",
            textContentFn: (template) => String(template.$counter),
        },
    },
};

export {
    CommitTemplate,
    renamingVisual,
    defaultCommitName,
    typesOfChange,
    varTypes,
};