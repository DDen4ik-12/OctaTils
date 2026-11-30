import { useState } from "preact/hooks";
import { varTypes } from "../../commitConfigs.js";
import Button from "../button/button.jsx";
import { useStoreDispatch } from "../../lib/store.js";
import { removeTemplate, updateTemplates } from "../../reducers/commitConfigs.js";

import * as styles from "./templateButton.css";

function TemplateButton({
    template,
    commitInput,
    setCommit,
    useTemplate,
    optInfo,
    used,
}) {
    const dispatch = useStoreDispatch();
    const [state, setState] = useState(Object.keys(varTypes).reduce((newState, type) => {
        if (template.hasVarOfType(type)) varTypes[type].onUsingState?.(template, newState);
        return newState;
    }, {}));

    const handleClick = () => {
        Object.keys(varTypes).forEach((type) => {
            if (template.hasVarOfType(type)) varTypes[type].handleClick?.(template, setState);
        });
        commitInput.focus();
        dispatch(updateTemplates());
        useTemplate(template);
    };
    const handleRemoveTemplate = (event) => {
        event.stopPropagation();
        dispatch(removeTemplate(template));
    };

    const removeSubbutton = (
        <span
            className={styles.subbutton}
            title="Remove this template"
            onClick={handleRemoveTemplate}
        >×</span>
    );
    const subbuttonsInfo = Object.keys(varTypes).reduce((subbuttonsInfo, type) => {
        if (template.hasVarOfType(type) && varTypes[type].subbutton)
            subbuttonsInfo.push(varTypes[type].subbutton);
        return subbuttonsInfo;
    }, []);

    return (
        <Button
            title={template.desc}
            onClick={handleClick}
            outlined={used}
        >
            {template.name}
            {subbuttonsInfo.map((subbutton) => (
                <span
                    className={styles.subbutton}
                    title={subbutton.title}
                    onClick={subbutton.handleClick(template, setState)}
                >
                    {subbutton.textContentFn(template)}
                </span>
            ))}
            {!template.isCore && removeSubbutton}
        </Button>
    );
}

export default TemplateButton;