import { MeiliSearch } from "meilisearch";
import { Accessor, createMemo } from "solid-js";
import version from "./version";

export function useSearchClient(options: {
  host: string;
  apiKey: string;
  clientAgents?: string[];
}): Accessor<MeiliSearch> {
  return createMemo(() => {
    const { host, apiKey, clientAgents = [] } = options;
    return new MeiliSearch({
      host,
      apiKey,
      clientAgents: clientAgents.concat(
        `Meilisearch docs-searchbar.js (v${version}`,
      ),
    });
  });
}
