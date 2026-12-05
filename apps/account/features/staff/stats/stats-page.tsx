"use client";

import { Frame } from "@/features/shell/components/frame";
import { PageHeader } from "@/features/shell/components/page-header";
import { fetchEvents, fetchSeries, fetchValues, type EventProperty, type EventTotal, type PropertyValue, type SeriesPoint, type StatsSite } from "@/features/staff/stats/api";
import { Button } from "@nowly/ui";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

const RANGES = [7, 30, 90] as const;
// Constant on every event: nothing to learn from them.
const HIDDEN_PROPERTIES = new Set(["schema_version", "source"]);

const Bars = ({ rows }: {
  rows: {
    label: string;
    total: number;
  }[];
}) => {
  const max = Math.max(1, ...rows.map(({ total }) => total));

  return (
    <div className="flex flex-col gap-1">
      {rows.map(({ label, total }) => (
        <div key={label} className="flex items-center gap-2 text-sm">
          <span className="w-40 shrink-0 truncate text-foreground" title={label}>
            {label}
          </span>
          <div className="h-2 flex-1 rounded-full bg-muted">
            <div className="h-2 rounded-full bg-primary" style={{ width: `${(total / max) * 100}%` }} />
          </div>
          <span className="w-14 shrink-0 text-right tabular-nums text-muted-foreground">{total}</span>
        </div>
      ))}
    </div>
  );
};

const Detail = ({ site, days, event, properties }: {
  site: StatsSite;
  days: number;
  event: string;
  properties: string[];
}) => {
  const t = useTranslations("staff");
  const [series, setSeries] = useState<SeriesPoint[] | null>(null);
  const [values, setValues] = useState<Record<string, PropertyValue[]>>({});
  const [failed, setFailed] = useState(false);
  const key = properties.join(",");

  useEffect(() => {
    let live = true;
    setSeries(null);
    setValues({});
    setFailed(false);
    void Promise.all([
      fetchSeries(site, days, event),
      ...key
        .split(",")
        .filter(Boolean)
        .map(
          async (property) =>
            [
              property,
              await fetchValues(site, days, event, property)
            ] as const
        )
    ])
      .then(([points, ...entries]) => {
        if (!live) return;

        setSeries(points);
        setValues(Object.fromEntries(entries));
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [site, days, event, key]);

  if (failed) return (
    <p className="text-sm text-destructive">
      {t("error")}
    </p>
  );

  if (!series) return (
    <p className="text-sm text-muted-foreground">
      {t("loading")}
    </p>
  );

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="mb-2 text-xs font-medium text-muted-foreground">{t("stats-per-day")}</p>
        <Bars
          rows={series.map(({ day, total }) => ({
            label: day,
            total
          }))}
        />
      </div>
      {Object.entries(values).map(([property, rows]) => (
        <div key={property}>
          <p className="mb-2 text-xs font-medium text-muted-foreground">{property}</p>
          <Bars
            rows={rows.map(({ value, total }) => ({
              label: value,
              total
            }))}
          />
        </div>
      ))}
    </div>
  );
};

export const StatsPage = () => {
  const t = useTranslations("staff");
  const [site, setSite] = useState<StatsSite>("extension");
  const [days, setDays] = useState<number>(30);
  const [events, setEvents] = useState<EventTotal[] | null>(null);
  const [properties, setProperties] = useState<EventProperty[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    setEvents(null);
    setSelected(null);
    setFailed(false);
    fetchEvents(site, days)
      .then((answer) => {
        if (!live) return;

        setEvents(answer.events);
        setProperties(answer.properties);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [site, days]);

  return (
    <>
      <PageHeader title={t("stats-title")} description={t("stats-description")} />
      <div className="flex max-w-3xl flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          {(["extension", "web"] as const).map((value) => (
            <Button key={value} size="sm" variant={site === value ? "default" : "outline"} onClick={() => setSite(value)}>
              {t(`stats-site-${value}`)}
            </Button>
          ))}
          {RANGES.map((value) => (
            <Button key={value} size="sm" variant={days === value ? "default" : "outline"} onClick={() => setDays(value)}>
              {t("stats-days", { count: value })}
            </Button>
          ))}
        </div>
        {failed ? <p className="text-sm text-destructive">{t("stats-error")}</p> : null}
        {!events && !failed ? <p className="text-sm text-muted-foreground">{t("loading")}</p> : null}
        {events ? (
          <Frame title={t("stats-events", { count: events.length })} description={t("stats-events-description")} padded={false}>
            {events.length === 0 ? <p className="p-4 text-sm text-muted-foreground">{t("stats-empty")}</p> : null}
            {events.map(({ name, total }) => (
              <div key={name} className="flex flex-col gap-3 px-4 py-2">
                <button
                  type="button"
                  className="flex items-center justify-between text-left text-sm"
                  onClick={() => setSelected(selected === name ? null : name)}
                >
                  <code className="font-mono text-foreground">{name}</code>
                  <span className="tabular-nums text-muted-foreground">{total}</span>
                </button>
                {selected === name ? (
                  <Detail
                    site={site}
                    days={days}
                    event={name}
                    properties={properties.filter(({ event, property }) => event === name && !HIDDEN_PROPERTIES.has(property)).map(({ property }) => property)}
                  />
                ) : null}
              </div>
            ))}
          </Frame>
        ) : null}
      </div>
    </>
  );
};