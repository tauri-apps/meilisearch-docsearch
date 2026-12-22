import { Component } from "solid-js";
import { DownIcon } from "./icons/Down";
import { EnterIcon } from "./icons/Enter";
import { EscIcon } from "./icons/Esc";
import { MeilisearchDarkIcon } from "./icons/MeilisearchDark";
import { MeilisearchLightIcon } from "./icons/MeilisearchLight";
import { UpIcon } from "./icons/Up";

export type FooterTranslations = Partial<{
  selectText: string;
  selectKeyAriaLabel: string;
  navigateText: string;
  navigateUpKeyAriaLabel: string;
  navigateDownKeyAriaLabel: string;
  closeText: string;
  closeKeyAriaLabel: string;
  poweredByText: string;
}>;

export const DocSearchModalFooter: Component<{
  translations?: FooterTranslations;
}> = (props) => {
  return (
    <>
      <span class="docsearch-modal-footer-commands">
        <li>
          <kbd class="docsearch-modal-footer-commands-key">
            <EnterIcon
              aria-label={props.translations?.selectKeyAriaLabel ?? "Enter key"}
            />
          </kbd>
          <span class="docsearch-modal-footer-commands-label">
            {props.translations?.selectText ?? "to select"}
          </span>
        </li>
        <li>
          <kbd class="docsearch-modal-footer-commands-key">
            <DownIcon
              aria-label={
                props.translations?.navigateDownKeyAriaLabel ?? "Arrow down"
              }
            />
          </kbd>
          <kbd class="docsearch-modal-footer-commands-key">
            <UpIcon
              aria-label={
                props.translations?.navigateUpKeyAriaLabel ?? "Arrow up"
              }
            />
          </kbd>
          <span class="docsearch-modal-footer-commands-label">
            {props.translations?.navigateText ?? "to navigate"}
          </span>
        </li>
        <li>
          <kbd class="docsearch-modal-footer-commands-key">
            <EscIcon
              aria-label={props.translations?.closeKeyAriaLabel ?? "Escape key"}
            />
          </kbd>
          <span class="docsearch-modal-footer-commands-label">
            {props.translations?.closeText ?? "to close"}
          </span>
        </li>
      </span>
      <span class="docsearch-modal-footer-logo">
        <span class="docsearch-modal-footer-logo-label">
          {props.translations?.poweredByText ?? "Powered by"}
        </span>
        <a href="https://www.meilisearch.com/">
          <MeilisearchLightIcon class="docsearch-modal-footer-logo-icon docsearch-modal-footer-logo-light" />
          <MeilisearchDarkIcon class="docsearch-modal-footer-logo-icon docsearch-modal-footer-logo-dark" />
        </a>
      </span>
    </>
  );
};
