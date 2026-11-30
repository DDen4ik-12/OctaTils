import { CommitTemplate } from "../commitConfigs.js";

const ADD_TEMPLATE = "commitConfigs.addTemplate";
const REMOVE_TEMPLATE = "commitConfigs.removeTemplate";
const UPDATE_TEMPLATES = "commitConfigs.updateTemplates";
const SAVE_TEMPLATES = "commitConfigs.saveTemplates";
const ADD_SCOPE = "commitConfigs.addScope";
const REMOVE_SCOPE = "commitConfigs.removeScope";

const initialState = {
    templates: GM_getValue("templates", []).map((value) => CommitTemplate.deserialize(value)),
    scopes: GM_getValue("scopes", []).map(
        (value) => typeof value === "object" && value instanceof Object
            ? {
                scope: String(value.scope),
                scopeVars: Array.isArray(value.scopeVars) ? value.scopeVars : [],
            }
            : { scope: "", scopeVars: [] }
    ),
};

const reducer = (state, action) => {
    switch (action.type) {
        case ADD_TEMPLATE: {
            const newState = { ...state };
            newState.templates = [...newState.templates, action.template];
            GM_setValue(
                "templates",
                newState.templates.reduce((acc, template) => template.isCore
                    ? acc
                    : [...acc, template.serialize()], []),
            );
            return newState;
        }
        case REMOVE_TEMPLATE: {
            const newState = { ...state };
            newState.templates = newState.templates.toSpliced(
                newState.templates.indexOf(action.template),
                1,
            );
            GM_setValue(
                "templates",
                newState.templates.reduce((acc, template) => template.isCore
                    ? acc
                    : [...acc, template.serialize()], []),
            );
            return newState;
        }
        case UPDATE_TEMPLATES: {
            GM_setValue(
                "templates",
                state.templates.reduce((acc, template) => template.isCore
                    ? acc
                    : [...acc, template.serialize()], []),
            );
            return { ...state, templates: [...state.templates] };
        }
        case SAVE_TEMPLATES: {
            GM_setValue(
                "templates",
                state.templates.reduce((acc, template) => template.isCore
                    ? acc
                    : [...acc, template.serialize()], []),
            );
            return state;
        }
        case ADD_SCOPE: {
            const newState = { ...state };
            newState.scopes = [...newState.scopes, {
                scope: action.scope,
                scopeVars: action.scopeVars,
            }];
            GM_setValue("scopes", newState.scopes);
            return newState;
        }
        case REMOVE_SCOPE: {
            const newState = { ...state };
            newState.scopes = newState.scopes.toSpliced(action.index, 1);
            GM_setValue("scopes", newState.scopes);
            return newState;
        }
        default: return state;
    }
};

const addTemplate = (template) => ({ type: ADD_TEMPLATE, template });
const removeTemplate = (template) => ({ type: REMOVE_TEMPLATE, template });
const updateTemplates = () => ({ type: UPDATE_TEMPLATES });
const saveTemplates = () => ({ type: SAVE_TEMPLATES });
const addScope = (scope, scopeVars) => ({ type: ADD_SCOPE, scope, scopeVars });
const removeScope = (index) => ({ type: REMOVE_SCOPE, index });

export {
    reducer as default,
    initialState as commitConfigsInitState,
    addTemplate,
    removeTemplate,
    updateTemplates,
    saveTemplates,
    addScope,
    removeScope,
};