import type { JSX } from "@solidjs/web";
import { Component, For, Show, createSignal, onSettled } from "solid-js";
import { MagnifierIcon } from "./icons/Magnifier";
import { DocSearchHotKeys } from "./useDocSearchHotKeys";
import { isAlt, isAppleDevice, isCtrl } from "./utils";

export type ButtonTranslations = Partial<{
  buttonText: string;
  buttonAriaLabel: string;
}>;

export type DocSearchButtonProps = JSX.IntrinsicElements["button"] & {
  hotKeys: DocSearchHotKeys;
  translations?: ButtonTranslations;
};

const CTRL_KEY_DEFAULT = "Ctrl" as const;
const CTRL_KEY_APPLE = "⌘" as const;
const ALT_KEY_DEFAULT = "Alt" as const;
const ALT_KEY_APPLE = "Option" as const;

export const DocSearchButton: Component<DocSearchButtonProps> = (props) => {
  const keys = () => (props.hotKeys && props.hotKeys[0]?.split("+")) || [];

  const [ctrlKey, setCtrlKey] = createSignal<
    typeof CTRL_KEY_DEFAULT | typeof CTRL_KEY_APPLE | null
  >(null);
  const [altKey, setAltKey] = createSignal<
    typeof ALT_KEY_DEFAULT | typeof ALT_KEY_APPLE | null
  >(null);

  onSettled(() => {
    if (typeof navigator !== "undefined") {
      if (isAppleDevice()) {
        setCtrlKey(CTRL_KEY_APPLE);
        setAltKey(ALT_KEY_APPLE);
      } else {
        setCtrlKey(CTRL_KEY_DEFAULT);
        setAltKey(ALT_KEY_DEFAULT);
      }
    }
  });

  return (
    <button
      type="button"
      class="docsearch-btn"
      onClick={props.onClick}
      aria-label={props.translations?.buttonAriaLabel ?? "Search"}
    >
      <span class="docsearch-btn-icon-container">
        <MagnifierIcon class="docsearch-modal-btn-icon" />
      </span>
      <span class="docsearch-btn-placeholder">
        {props.translations?.buttonText ?? "Search"}
      </span>
      <Show when={keys().length}>
        <span class="docsearch-btn-keys">
          <For each={keys()}>
            {(k) => (
              <kbd class="docsearch-btn-key">
                {isCtrl(k)
                  ? ctrlKey()
                  : isAlt(k)
                    ? altKey()
                    : k[0].toUpperCase() + k.slice(1)}
              </kbd>
            )}
          </For>
        </span>
      </Show>
    </button>
  );
};
