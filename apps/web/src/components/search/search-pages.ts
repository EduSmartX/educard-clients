/**
 * Turns the user's (already filtered) sidebar into page-search entries, so typing a
 * module name finds its screens with no API call.
 */
import { synonymsFor } from '@educard/shared';
import type { SidebarItem, SidebarSection } from '@/components/layout/dashboard-sidebar';
import type { SearchPageOption } from './use-global-search';

/** Section titles are upper case in the config ("FEE MANAGEMENT"); show them in title case. */
function titleCase(text: string | undefined): string | undefined {
  if (!text) {
    return undefined;
  }
  return text.toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function toEntries(items: SidebarItem[], section: string | undefined): SearchPageOption[] {
  return items.flatMap((item) => {
    const own: SearchPageOption[] = item.path
      ? [
          {
            id: item.id,
            label: item.label,
            section,
            path: item.path,
            icon: item.icon,
            keywords: [...synonymsFor(item.label), ...synonymsFor(section ?? '')],
          },
        ]
      : [];
    return [...own, ...toEntries(item.children ?? [], section ?? item.label)];
  });
}

export function buildPageEntries(sections: SidebarSection[]): SearchPageOption[] {
  return sections.flatMap((section) => toEntries(section.items, titleCase(section.title)));
}
