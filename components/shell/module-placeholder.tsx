import Link from "next/link";
import {
  EmptyState,
  PageHeader,
  Panel,
  Row,
  Tag,
  buttonVariants,
} from "@/components/daymark";
import { HeaderUtilities } from "./header-utilities";

export function ModulePlaceholder({
  title,
  subtitle,
  phase,
  emptyMessage,
  plannedItems,
}: {
  title: string;
  subtitle: string;
  phase: string;
  emptyMessage: string;
  plannedItems: string[];
}) {
  return (
    <>
      <PageHeader
        compact
        title={title}
        subtitle={subtitle}
        utilities={<HeaderUtilities />}
      />

      <Panel title="Planned scope" meta={phase}>
        <EmptyState
          message={emptyMessage}
          action={
            <Link
              href="/settings"
              className={buttonVariants({ variant: "secondary" })}
            >
              Review preferences
            </Link>
          }
        />

        <div className="mt-2 flex flex-col">
          {plannedItems.map((item, idx) => (
            <Row
              key={item}
              first={idx === 0}
              title={item}
              trailing={<Tag>{phase}</Tag>}
            />
          ))}
        </div>
      </Panel>
    </>
  );
}
