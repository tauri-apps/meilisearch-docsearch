import { Hit, Hits } from "meilisearch";
import {
  Component,
  createSignal,
  For,
  Match,
  onSettled,
  Show,
  Switch,
} from "solid-js";
import { DocSearchProps } from "./DocSearch";
import {
  DocSearchModalFooter,
  FooterTranslations,
} from "./DocSearchModalFooter";
import {
  DocSearchModalSearchBox,
  SearchBoxTranslations,
} from "./DocSearchModalSearchBox";
import { EnterIcon } from "./icons/Enter";
import { useSearchClient } from "./useSearchClient";
import trapFocus from "./trapFocus";
import * as utils from "./utils";

export type ModalTranslations = Partial<{ linkToTheResultAriaLabel: string }> &
  FooterTranslations &
  SearchBoxTranslations;

export type DocSearchModalProps = DocSearchProps & {
  translations?: ModalTranslations;
  onClose?: () => void;
  initialQuery?: string;
};

type FormattedHit = {
  index: number;
  category: string | null;
  subcategory: string | null;
  title: string | null;
  text: string | null;
  url: string | null;
};

enum ScreenState {
  Results = 0,
  NoResults,
  Error,
  EmptyQuery,
}

export const DocSearchModal: Component<DocSearchModalProps> = (props) => {
  const environment = () => props.environment ?? window;

  // We rely on a CSS property to set the modal height to the full viewport height
  // because all mobile browsers don't compute their height the same way.
  // See https://css-tricks.com/the-trick-to-viewport-units-on-mobile/
  let modalRef: HTMLDivElement | undefined;
  function setFullViewportHeight() {
    if (modalRef) {
      const vh = environment().innerHeight * 0.01;
      modalRef.style.setProperty("--docsearch-vh", `${vh}px`);
    }
  }
  const searchClient = useSearchClient(props);
  const [loading, setLoading] = createSignal(false);
  const [query, setQuery] = createSignal("");
  const [activeItemIndex, setActiveItemIndex] = createSignal(0);
  const [hitCategories, setHitsCategories] = createSignal<string[]>([]);
  const [hits, setHits] = createSignal<FormattedHit[]>([]);
  const [screenState, setScreenState] = createSignal<ScreenState>(
    ScreenState.EmptyQuery,
  );

  // AbortController for cancelling previous search requests
  let abortController: AbortController | null = null;
  let searchTimeout: ReturnType<typeof setTimeout> | undefined;

  function onKeyDown(
    e: KeyboardEvent & {
      currentTarget: HTMLInputElement;
      target: Element;
    },
  ) {
    // keyCode is deprecated but several documents recommend keyCode for this IME use case
    // See: https://developer.mozilla.org/en-US/docs/Web/API/Element/keydown_event#keydown_events_with_ime
    if (props.checkCompositionEvent && (e.isComposing || e.keyCode === 229)) {
      return;
    }

    // select previous/next item
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const count = hits().length;
      if (count === 0) return;
      const offset = e.key === "ArrowDown" ? 1 : -1;
      const nextIndex = setActiveItemIndex(
        (index) => (index + offset + count) % count,
      );

      environment()
        .document.getElementById(`docsearch-hit-item-${nextIndex}`)
        ?.scrollIntoView({
          block: nextIndex === 0 ? "center" : "nearest",
          behavior: "smooth",
        });
    }

    // open the selected item
    if (e.key === "Enter") {
      e.preventDefault();

      const url = hits()[activeItemIndex()]?.url;

      if (!url) return;

      // if ctrl key is pressed, open the result in a new tab and focus it
      if (e.ctrlKey || e.metaKey) {
        const windowRef = environment().open(url, "_blank", "noopener");
        windowRef?.focus();
      } else if (e.shiftKey) {
        // else if shift key is pressed, open the result in a new window
        environment().open(url, "_blank", "noopener");
      } else {
        // else open the result in the same window
        environment().location.assign(url);
      }

      // close the modal
      if (!e.shiftKey && !e.ctrlKey && !e.metaKey) {
        props.onClose?.();
      }
    }
  }

  function resetState(screenState: ScreenState = ScreenState.EmptyQuery) {
    setLoading(false);
    setScreenState(screenState);
    setHits([]);
    setHitsCategories([]);
    setActiveItemIndex(0);
  }

  function onReset() {
    clearTimeout(searchTimeout);
    abortController?.abort();
    abortController = null;
    setQuery("");
    resetState();
  }

  function search(query: string) {
    if (abortController) abortController.abort();

    abortController = new AbortController();
    const currentController = abortController;

    setLoading(true);
    searchClient()
      .index(props.indexUid)
      .search(
        query,
        {
          attributesToHighlight: ["*"],
          attributesToCrop: [`content`],
          cropLength: 30,
          ...props.searchParams,
        },
        {
          signal: abortController.signal,
        },
      )
      .catch((e) => {
        // Don't show error if request was aborted (user is still typing)
        if (e.name === "AbortError") {
          return;
        }
        // Check if this is still the current request before showing error
        if (currentController.signal.aborted) {
          return;
        }
        resetState(ScreenState.Error);
        console.error(e);
      })
      .then((res) => {
        // Check if this request was cancelled
        if (currentController.signal.aborted) {
          return;
        }

        if (!res) {
          resetState(ScreenState.Error);
          return;
        }

        if (res.hits.length === 0) {
          resetState(ScreenState.NoResults);
          return;
        }

        const [hits, catgeories] = formatHits(res.hits);
        setLoading(false);
        setScreenState(
          hits.length === 0 ? ScreenState.NoResults : ScreenState.Results,
        );
        setActiveItemIndex(0);
        setHits(hits);
        setHitsCategories(catgeories);
      });
  }

  onSettled(() => {
    const view = environment();
    view.document.body.classList.add("docsearch--active");
    setFullViewportHeight();
    view.addEventListener("resize", setFullViewportHeight);

    const initialQuery = props.initialQuery;
    if (initialQuery) {
      setQuery(initialQuery);
      search(initialQuery);
    }

    return () => {
      clearTimeout(searchTimeout);
      abortController?.abort();
      view.document.body.classList.remove("docsearch--active");
      view.removeEventListener("resize", setFullViewportHeight);
    };
  });

  function onInput(
    e: InputEvent & {
      currentTarget: HTMLInputElement;
      target: Element;
    },
  ) {
    const query = e.currentTarget.value;
    if (!query) {
      onReset();
      return;
    }

    setQuery(query);
    clearTimeout(searchTimeout);
    const delay = props.debounceDuration ?? 200;
    if (delay) {
      searchTimeout = setTimeout(() => search(query), delay);
    } else {
      search(query);
    }
  }

  return (
    <div
      class="docsearch-modal-container"
      role="button"
      tabindex={0}
      ref={(element) => {
        modalRef = element;
      }}
      onMouseDown={(e) => e.target === e.currentTarget && props.onClose?.()}
    >
      <div class="docsearch-modal" onKeyDown={trapFocus}>
        <header class="docsearch-modal-search-container">
          <DocSearchModalSearchBox
            loading={loading()}
            query={query()}
            onInput={onInput}
            onKeyDown={onKeyDown}
            onReset={onReset}
            onClose={props.onClose}
            translations={props.translations}
          />
        </header>

        <main class="docsearch-modal-search-hits-container">
          <Switch>
            <Match when={screenState() === ScreenState.EmptyQuery}>
              <div class="docsearch-modal-empty-query" />
            </Match>

            <Match when={screenState() === ScreenState.Error}>
              <div class="docsearch-modal-error">
                <p class="docsearch-modal-title">
                  An error has occured. Please try again...
                </p>
              </div>
            </Match>

            <Match when={screenState() === ScreenState.NoResults}>
              <div class="docsearch-modal-no-search-hits">
                <p class="docsearch-modal-title">No results for "{query()}"</p>
                <Show when={hitCategories().length > 0}>
                  <div class="docsearch-modal-no-search-hits-suggestions-list">
                    <p class="docsearch-modal-no-search-hits-help-text">
                      Try searching for:
                    </p>
                    <ul>
                      <For each={hitCategories()}>
                        {(category) => (
                          <li>
                            <button
                              class="docsearch-modal-no-search-hits-suggestion"
                              type="button"
                              onClick={() => setQuery(category)}
                            >
                              {category}
                            </button>
                          </li>
                        )}
                      </For>
                    </ul>
                  </div>
                </Show>
              </div>
            </Match>

            <Match when={screenState() === ScreenState.Results}>
              <For each={hitCategories()}>
                {(category) => (
                  <section>
                    <div class="docsearch-modal-search-hits-category">
                      {category}
                    </div>
                    <ul role="listbox">
                      <For each={hits().filter((h) => h.category === category)}>
                        {(hit) => (
                          <li
                            role="option"
                            aria-selected={
                              hit.index === activeItemIndex() ? "true" : "false"
                            }
                            id={`docsearch-hit-item-${hit.index}`}
                            onMouseEnter={() => setActiveItemIndex(hit.index)}
                            class={
                              hit.index === activeItemIndex()
                                ? "docsearch-modal-search-hits-item docsearch-modal-search-hits-item--active"
                                : "docsearch-modal-search-hits-item"
                            }
                          >
                            <a
                              href={hit.url || "#"}
                              aria-label={
                                props.translations?.linkToTheResultAriaLabel ??
                                "Link to the result"
                              }
                              onClick={(e) => {
                                // close the modal
                                if (!e.shiftKey && !e.ctrlKey && !e.metaKey) {
                                  props.onClose?.();
                                }
                              }}
                            >
                              <span class="docsearch-modal-search-hits-item-text-container">
                                <p
                                  class="docsearch-modal-search-hits-item-title"
                                  innerHTML={
                                    (hit.subcategory || "") +
                                    (hit.subcategory && hit.title && " | ") +
                                    (hit.title || "")
                                  }
                                ></p>
                                <p
                                  class="docsearch-modal-search-hits-item-text"
                                  innerHTML={hit.text || ""}
                                ></p>
                              </span>
                              <span
                                class="docsearch-modal-search-hits-item-trailing-icon-container"
                                aria-hidden="true"
                              >
                                <EnterIcon class="docsearch-modal-search-hits-item-trailing-icon" />
                              </span>
                            </a>
                          </li>
                        )}
                      </For>
                    </ul>
                  </section>
                )}
              </For>
            </Match>
          </Switch>
        </main>

        <footer class="docsearch-modal-footer">
          <DocSearchModalFooter translations={props.translations} />
        </footer>
      </div>
    </div>
  );
};

function formatHits(
  receivedHits: Hits<Record<string, any>>,
): [FormattedHit[], string[]] {
  const clonedHits = utils.deepClone(receivedHits);
  const hits = clonedHits.map((hit) => {
    if (hit._formatted) {
      const cleanFormatted = utils.replaceNullString(hit._formatted);
      hit._formatted = utils.renameKeysWithLevels(cleanFormatted, "hierarchy_");
    }
    const cleanHit = utils.replaceNullString(hit);
    return utils.renameKeysWithLevels(cleanHit, "hierarchy_");
  });

  const groupedHits = utils.groupBy(hits, "lvl0");

  const formattedHits: FormattedHit[] = Object.entries(groupedHits)
    .map(([k, v]) =>
      v.map((hit) => ({
        category: k,
        subcategory: utils.getHighlightedValue(hit, "lvl1") || k,
        title: utils
          .compact([
            utils.getHighlightedValue(hit, "lvl2"),
            utils.getHighlightedValue(hit, "lvl3"),
            utils.getHighlightedValue(hit, "lvl4"),
            utils.getHighlightedValue(hit, "lvl5"),
            utils.getHighlightedValue(hit, "lvl6"),
          ])
          .join('<span aria-hidden="true"> › </span>'),
        text: utils.getSnippetedValue(hit, "content"),
        url: formatURL(hit),
      })),
    )
    .flat()
    .map((h, index) => ({
      index,
      ...h,
    }));
  return [formattedHits, Object.keys(groupedHits)];
}

function formatURL(hit: Hit): string | null {
  const { url, anchor } = hit;
  if (url) {
    const containsAnchor = url.indexOf("#") !== -1;
    if (containsAnchor) return url;
    else if (anchor) return `${hit.url}#${hit.anchor}`;
    return url;
  } else if (anchor) return `#${hit.anchor}`;
  console.warn("no anchor nor url for : ", JSON.stringify(hit));
  return null;
}
