import { useEffect } from "react";

/**
 * Sets document.title while the component is mounted.
 * @param {string} title
 */
export function useDocumentTitle(title) {
  useEffect(() => {
    const prev = document.title;
    document.title = title ? `${title} · IMS` : "IMS";
    return () => {
      document.title = prev;
    };
  }, [title]);
}
