import { useTranslation } from "react-i18next";
import styles from "./VariantPicker.module.css";
import { selectValue, valueState } from "../../utils/variants";

// One row of buttons per option (اللون: رمادي | بيج ...).
// selection: { [optionName]: value }; onChange gets the new selection.
export default function VariantPicker({ item, selection, onChange }) {
  const { t } = useTranslation();

  return (
    <div className={styles.picker}>
      {item.options.map((option) => (
        <fieldset key={option.name} className={styles.option}>
          <legend className={styles.legend}>
            {option.name}:{" "}
            <span className={styles.chosen}>{selection?.[option.name]}</span>
          </legend>
          <div className={styles.values}>
            {option.values.map((value) => {
              const state = valueState(item, selection, option.name, value);
              const isSelected = selection?.[option.name] === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={isSelected}
                  title={state === "soldOut" ? t("item.soldOut") : undefined}
                  className={[
                    styles.value,
                    isSelected && styles.selected,
                    state === "soldOut" && styles.soldOut,
                    state === "other" && styles.other,
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onClick={() =>
                    onChange(selectValue(item, selection, option.name, value))
                  }
                >
                  {value}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
