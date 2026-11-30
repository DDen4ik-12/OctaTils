import { combineReducers } from "../lib/store.js";
import commitConfigsReducer, { commitConfigsInitState } from "./commitConfigs.js";

const initialState = {
    commitConfigs: commitConfigsInitState,
};

const reducer = combineReducers({
    commitConfigs: commitConfigsReducer,
});

export { reducer as default, initialState };