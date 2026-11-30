import { createContext } from "preact";
import { useState, useContext, useEffect } from "preact/hooks";

class Store {
    constructor(reducer, initialState) {
        this.reducer = reducer;
        this._state = initialState;
        this.listeners = new Set();
        this.dispatch = this.dispatch.bind(this);
        this.addListener = this.addListener.bind(this);
        this.removeListener = this.removeListener.bind(this);
    }
    get state() {
        return this._state;
    }
    dispatch(action) {
        const newState = this.reducer(this._state, action);
        if (newState !== this._state) {
            this._state = newState;
            for (const listener of this.listeners) {
                listener(newState);
            }
        }
    }
    addListener(listener) {
        this.listeners.add(listener);
    }
    removeListener(listener) {
        this.listeners.delete(listener);
    }
}

const combineReducers = (reducers) => (state, action) => {
    let changed = false;
    for (const key in reducers) {
        const newState = reducers[key](state[key], action);
        if (newState !== state[key]) {
            changed = true;
            state[key] = newState;
        }
    }
    return changed ? { ...state } : state;
};

const useStore = (clbk) => {
    const store = useContext(StoreProvider);
    const [state, setState] = useState(clbk ? clbk(store.state) : store.state);

    const storeListener = (newState) => setState(clbk ? clbk(newState) : newState);

    useEffect(() => {
        store.addListener(storeListener);
        return () => store.removeListener(storeListener);
    }, []);

    return state;
};

const useStoreDispatch = (clbk) => {
    const store = useContext(StoreProvider);
    return clbk ? clbk(store.dispatch) : store.dispatch;
};

const StoreProvider = createContext(null);

export {
    Store,
    combineReducers,
    useStore,
    useStoreDispatch,
    StoreProvider,
};