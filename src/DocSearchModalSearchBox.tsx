import { Component, onSettled, Show } from "solid-js";
import { CloseIcon } from "./icons/Close";
import { MagnifierIcon } from "./icons/Magnifier";
import { LoadingIcon } from "./icons/Loading";

export type SearchBoxTranslations = Partial<{
  searchDocsPlaceHolder: string;
  resetButtonTitle: string;
  resetButtonAriaLabel: string;
  cancelButtonText: string;
  cancelButtonAriaLabel: string;
}>;

export const DocSearchModalSearchBox: Component<{
  loading: boolean;
  query: string;
  onInput?: (
    e: InputEvent & {
      currentTarget: HTMLInputElement;
      target: Element;
    },
  ) => void;
  onKeyDown?: (
    e: KeyboardEvent & {
      currentTarget: HTMLInputElement;
      target: Element;
    },
  ) => void;
  onReset?: () => void;
  onClose?: () => void;
  translations?: SearchBoxTranslations;
}> = (props) => {
  let searchInputRef: HTMLInputElement | undefined;
  onSettled(() => searchInputRef?.focus());

  return (
    <>
      <form
        class="docsearch-modal-search-input-form"
        onSubmit={(e) => e.preventDefault()}
        onReset={(event) => {
          event.preventDefault();
          props.onReset?.();
        }}
      >
        <Show
          when={props.loading}
          fallback={<MagnifierIcon class="docsearch-modal-search-input-icon" />}
        >
          <LoadingIcon class="docsearch-modal-search-input-icon docsearch-modal-search-input-loading-icon" />
        </Show>
        <input
          type="search"
          class="docsearch-modal-search-input"
          placeholder={props.translations?.searchDocsPlaceHolder ?? "Search"}
          value={props.query}
          ref={(element) => {
            searchInputRef = element;
          }}
          onInput={props.onInput}
          onKeyDown={props.onKeyDown}
        />
        <button
          type="reset"
          title={props.translations?.resetButtonTitle ?? "Clear the query"}
          class="docsearch-modal-search-input-reset"
          aria-label={
            props.translations?.resetButtonAriaLabel ?? "Clear the query"
          }
          hidden={!props.query}
        >
          <CloseIcon class="docsearch-modal-search-input-reset-icon" />
        </button>
      </form>

      <button
        type="reset"
        aria-label={props.translations?.cancelButtonAriaLabel ?? "Cancel"}
        class="docsearch-modal-search-cancel-btn"
        onClick={props.onClose}
      >
        {props.translations?.cancelButtonText ?? "Cancel"}
      </button>
    </>
  );
};
