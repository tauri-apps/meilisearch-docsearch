import { render } from "@solidjs/web";
import { DocSearch, type DocSearchProps } from "./DocSearch";

export interface DocSearchOptions extends DocSearchProps {
  /* Container in which the search button will be added to. */
  container: HTMLElement | string;
}

/**
 * Adds a search button to the specified container and setups necessary hotkeys to open the search modal.
 *
 * @returns a function to destroy and remove the search button and the hotkeys listeners.
 */
export function docsearch(props: DocSearchOptions): () => void {
  return render(
    () => <DocSearch {...props} />,
    typeof props.container === "string"
      ? (props.environment ?? window).document.querySelector<HTMLElement>(
          props.container,
        )!
      : props.container,
  );
}

export default docsearch;
