import * as styles from "./input.css";

function Input({ ...props }) {
    return (
        <span className={styles.inputWrapper}>
            <input
                className={styles.input}
                {...props}
            />
        </span>
    );
}

export default Input;