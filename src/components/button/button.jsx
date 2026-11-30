import classNames from "../../lib/classNames.js";

import * as styles from "./button.css";

function Button({ variant = "default", outlined, children, ...props }) {
    return (
        <div
            className={classNames(styles.button, {
                [styles.buttonDefault]: variant === "default",
                [styles.buttonPrimary]: variant === "primary",
                [styles.buttonOutlined]: outlined,
            })}
            {...props}
        >
            <span className={styles.buttonContent}>
                <span className={styles.buttonLabel}>
                    {children}
                </span>
            </span>
        </div>
    );
}

export default Button;