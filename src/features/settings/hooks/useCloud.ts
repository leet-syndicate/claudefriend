import { useCallback, useEffect, useState } from "react";
import { getCloudStatus } from "../../ai/api";
import type { CloudSettings, CloudStatus } from "../../ai/types";

const NONE: CloudStatus = { url: null, hasKey: false, usedThisMonth: 0 };

/** Whether a key is stored for the chosen address, and this month's usage. */
export function useCloud(cloud: CloudSettings | undefined) {
  const [status, setStatus] = useState(NONE);
  const provider = cloud?.provider;
  const url = cloud?.url;

  const refresh = useCallback(() => {
    if (!cloud) return;
    getCloudStatus(cloud)
      .then(setStatus)
      .catch(() => setStatus(NONE));
  }, [cloud]);

  // Only the address matters; `refresh` changes with every other setting too.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(refresh, [provider, url]);

  const agreed = !!cloud?.enabled && cloud.consentUrl === status.url;
  const keyed = status.hasKey || !!status.url?.startsWith("http://");
  const ready = agreed && keyed && !!cloud?.model && !!cloud.edit;
  return { status, refresh, agreed, ready };
}
