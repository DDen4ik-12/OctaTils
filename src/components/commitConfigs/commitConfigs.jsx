import { useState, useEffect } from "preact/hooks";
import { CommitTemplate, typesOfChange, varTypes } from "../../commitConfigs.js";
import Button from "../button/button.jsx";
import Input from "../input/input.jsx";
import TemplateButton from "../templateButton/templateButton.jsx";
import { useStore, useStoreDispatch } from "../../lib/store.js";
import { addTemplate, addScope, removeScope } from "../../reducers/commitConfigs.js";

import * as styles from "./commitConfigs.css";

function CommitConfigs({
    parent,
    isPullRequest,
    commitInput,
    setCommit,
    optInfo,
}) {
    const [usedConfigs, setUsedConfigs] = useState({
        template: new CommitTemplate({
            name: "",
            typeOfChange: typesOfChange.feat,
            scope: "",
        }),
        templateIsListed: false,
        listedScopeI: -1,
        currentScope: "",
        currentSubject: typesOfChange.feat.defaultSubject,
    });
    const commitConfigs = useStore((state) => state.commitConfigs);
    const dispatch = useStoreDispatch();

    const handleActionsToUnlistedTemplate = (actions) => {
        const templateInfo = usedConfigs.templateIsListed
            ? {
                ...usedConfigs.template.serialize(),
                scope: "$",
                scopeVars: [{ type: "text", text: usedConfigs.currentScope }],
                subject: "$",
                subjectVars: [{ type: "text", text: usedConfigs.currentSubject }],
            }
            : usedConfigs.template.serialize();
        for (const action of actions) {
            switch (action.type) {
                case "typeOfChange":
                    templateInfo.typeOfChange = action.typeOfChange.enum;
                    break;
                case "scope":
                    templateInfo.scope = action.scope;
                    templateInfo.scopeVars = action.scopeVars;
                    break;
                case "subject":
                    templateInfo.subject = "$";
                    templateInfo.subjectVars = [{ type: "text", text: action.subject }];
                    break;
            }
        }
        const template = CommitTemplate.deserialize(templateInfo);
        setUsedConfigs((usedConfigs) => {
            const newUsedConfigs = {
                ...usedConfigs,
                template,
                templateIsListed: false,
            };
            if (actions.some((action) => action.type === "subject")) {
                newUsedConfigs.currentSubject = template.filledSubject(isPullRequest, optInfo);
            }
            if (actions.some((action) => action.type === "scope")) {
                newUsedConfigs.currentScope = template.filledScope(isPullRequest, optInfo);
                newUsedConfigs.listedScopeI = -1;
            }
            return newUsedConfigs;
        });
    };

    const handleCreateTemplate = () => {
        const name = prompt("New template: Name", "My Template");
        const typeOfChange =
            prompt(`New template: Type of change (available: ${Object.keys(typesOfChange).join(", ")})`);

        let scope = prompt("New template: Scope (use $ for vars)");
        const scopeVarsCount = scope.match(/\$/g)?.length ?? 0;
        let scopeVars = [];
        for (let i = 0; i < scopeVarsCount; i++) {
            const varProps = {};
            varProps.type =
                prompt(`New template - Scope var #${i + 1}/${scopeVarsCount}: Type (available: ${Object.keys(varTypes).join(", ")})`);
            varTypes[varProps.type].onCreateVar?.(`New template - Scope var #${i + 1}/${scopeVarsCount}`, varProps);
            scopeVars.push(varProps);
        }

        let subject = prompt(
            "New template: Subject (use $ for vars)",
            "*subject of my template*",
        );
        const subjectVarsCount = subject.match(/\$/g)?.length ?? 0;
        let subjectVars = [];
        for (let i = 0; i < subjectVarsCount; i++) {
            const varProps = {};
            varProps.type =
                prompt(`New template - Subject var #${i + 1}/${subjectVarsCount}: Type (available: ${Object.keys(varTypes).join(", ")})`);
            varTypes[varProps.type].onCreateVar?.(`New template - Subject var #${i + 1}/${subjectVarsCount}`, varProps);
            subjectVars.push(varProps);
        }

        const newTemplate = new CommitTemplate({
            name,
            typeOfChange: typesOfChange[typeOfChange] ?? typesOfChange.feat,
            scope,
            scopeVars,
            subject,
            subjectVars,
        });
        dispatch(addTemplate(newTemplate));
    };

    const handleUseTemplate = (template) => {
        setUsedConfigs((usedConfigs) => ({
            ...usedConfigs,
            template,
            templateIsListed: true,
            listedScopeI: -1,
            currentScope: template.filledScope(isPullRequest, optInfo),
            currentSubject: template.filledSubject(isPullRequest, optInfo),
        }));
    };

    const handleSetTypeOfChangeWithRewrite = (event, typeOfChange) => {
        event.stopPropagation();
        handleActionsToUnlistedTemplate([
            { type: "typeOfChange", typeOfChange },
            { type: "subject", subject: typeOfChange.defaultSubject },
        ]);
    };

    const handleCreateScope = () => {
        let scope = prompt("New scope: Scope (use $ for vars)");
        console.log(scope);

        const scopeVarsCount = scope.match(/\$/g)?.length ?? 0;
        let scopeVars = [];
        for (let i = 0; i < scopeVarsCount; i++) {
            const varProps = {};
            varProps.type =
                prompt(`New scope - Scope var #${i + 1}/${scopeVarsCount}: Type (available: ${Object.keys(varTypes).join(", ")})`);
            varTypes[varProps.type].onCreateVar?.(`New scope - Scope var #${i + 1}/${scopeVarsCount}`, varProps);
            scopeVars.push(varProps);
        }

        dispatch(addScope(scope, scopeVars));
    };

    const handleSetScope = (scope, listedScopeI) => {
        handleActionsToUnlistedTemplate([
            { type: "scope", scope: scope.scope, scopeVars: scope.scopeVars },
        ]);
        setUsedConfigs((usedConfigs) => ({
            ...usedConfigs,
            currentScope: usedConfigs.template.filledScope(isPullRequest, optInfo),
            listedScopeI,
        }));
    };

    const handleRemoveScope = (event, index) => {
        event.stopPropagation();
        dispatch(removeScope(index));
        setUsedConfigs((usedConfigs) => ({
            ...usedConfigs,
            listedScopeI: -1,
        }));
    };

    const handleSetSubject = (subject) => {
        handleActionsToUnlistedTemplate([{ type: "subject", subject }]);
        setUsedConfigs((usedConfigs) => ({
            ...usedConfigs,
            currentSubject: subject,
        }));
    };

    useEffect(() => {
        parent.style.display = "none";
    }, []);

    useEffect(() => {
        setCommit(usedConfigs.template.commitMsg(isPullRequest, optInfo));
    }, [
        usedConfigs.template.typeOfChange,
        usedConfigs.currentScope,
        usedConfigs.currentSubject,
    ]);

    return (
        <div className={styles.commitConfigs}>
            <div className={styles.label}>
                <span>Templates</span>
            </div>
            <div className={styles.buttonsGroup}>
                {commitConfigs.templates.map((template) => (
                    <TemplateButton
                        template={template}
                        commitInput={commitInput}
                        setCommit={setCommit}
                        useTemplate={handleUseTemplate}
                        optInfo={optInfo}
                        used={template === usedConfigs.template}
                    />
                ))}
                <Button
                    variant="primary"
                    onClick={handleCreateTemplate}
                >+</Button>
            </div>

            <div className={styles.label}>
                <span>Type of change</span>
            </div>
            <div className={styles.buttonsGroup}>
                {Object.values(typesOfChange).map((typeOfChange) => (
                    <Button
                        title={typeOfChange.desc}
                        onClick={() => handleActionsToUnlistedTemplate([{
                            type: "typeOfChange",
                            typeOfChange,
                        }])}
                        outlined={typeOfChange === usedConfigs.template.typeOfChange}
                    >
                        {typeOfChange.name}
                        <span
                            className={styles.subbutton}
                            title="Select this type of change, and rewrite subject"
                            onClick={(event) => handleSetTypeOfChangeWithRewrite(
                                event,
                                typeOfChange
                            )}
                        >↻</span>
                    </Button>
                ))}
            </div>

            <div className={styles.label}>
                <span>Scope</span>
            </div>
            <div className={styles.buttonsGroup}>
                {isPullRequest ? null : (
                    <Button
                        onClick={() => handleSetScope({
                            scope: "$",
                            scopeVars: [{ type: "file" }],
                        }, 0)}
                        outlined={usedConfigs.listedScopeI === 0}
                    >📄 Filename</Button>
                )}
                {commitConfigs.scopes.map((scope, i) => (
                    <Button
                        onClick={() => handleSetScope(scope, i + (isPullRequest ? 0 : 1))}
                        outlined={usedConfigs.listedScopeI === i + (isPullRequest ? 0 : 1)}
                    >
                        {scope.scope}
                        <span
                            className={styles.subbutton}
                            title="Remove this scope"
                            onClick={(event) => handleRemoveScope(event, i)}
                        >×</span>
                    </Button>
                ))}
                <Button
                    variant="primary"
                    onClick={handleCreateScope}
                >+</Button>
            </div>
            <Input
                value={usedConfigs.currentScope}
                onInput={(event) => handleSetScope({
                    scope: "$",
                    scopeVars: [{ type: "text", text: event.target.value }],
                }, -1)}
            />

            <div className={styles.label}>
                <span>Commit subject</span>
            </div>
            <Input
                value={usedConfigs.currentSubject}
                onInput={(event) => handleSetSubject(event.target.value)}
            />

            <div className={styles.commitMsgPreview}>
                <span>{usedConfigs.template.commitMsg(isPullRequest, optInfo)}</span>
            </div>
        </div>
    );
}

export default CommitConfigs;