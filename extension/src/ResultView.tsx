import { Progress } from "@/components/ui/progress";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@/components/ui/collapsible";
import { Checkbox } from "@/components/ui/checkbox";
import { useI18n } from "./i18n";
import { Button } from "@/components/ui/button";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { Radar, ChevronDown, ChevronUp, Copy, Check } from "lucide-react";
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from "@/components/ui/empty";
import {
  abuseScoreBand,
  confidenceBand,
  type LookupResult,
  type AbuseSection,
} from "../../shared/intelligence";
import {
  resultOf,
  scannerVendors,
  verdictLabels,
  classLabel,
  countryLabel,
} from "./result-model";
import type { Row } from "./model";

function Verdict({
  code,
  value,
  prefix,
}: {
  code: string;
  value?: number;
  prefix?: string;
}) {
  const { t } = useI18n();
  return (
    <Badge
      variant="outline"
      data-tone={
        code === "malicious"
          ? "danger"
          : code === "benign"
            ? "success"
            : code === "suspicious" || code === "disagreed"
              ? "warning"
              : undefined
      }
    >
      {prefix}
      {t(verdictLabels[code] || code)}
      {value != null && (code === "malicious" || code === "suspicious")
        ? ` ${value}`
        : ""}
    </Badge>
  );
}
function InfoBadges({ row }: { row: Row }) {
  const { t } = useI18n();
  const { infos } = resultOf(row);
  if (!infos.length) return null;
  return (
    <div className="flex flex-wrap gap-1">
      {infos.map((info) => (
        <Badge key={info.kind} variant="secondary">
          {info.kind === "cdn"
            ? "CDN"
            : info.kind === "torExit"
              ? t("Tor 出口")
              : info.value}
        </Badge>
      ))}
    </div>
  );
}
function Messages({ row }: { row: Row }) {
  const { t, errorText } = useI18n();
  return (
    <>
      {row.errors.map((message, i) => (
        <Alert key={i} variant="destructive">
          <AlertDescription>{errorText(message)}</AlertDescription>
        </Alert>
      ))}
      {!row.sections && row.status === "done" && (
        <Alert>
          <AlertDescription>
            {t("舊紀錄只保存摘要，請重新查詢取得桌面版完整判定與欄位。")}
          </AlertDescription>
        </Alert>
      )}
    </>
  );
}
// Long free-text fields stay readable in the 600px popup: preview first.
const COMMENT_PREVIEW_CHARS = 240;
const COMMENT_PREVIEW_LINES = 4;
const LIST_PREVIEW_ITEMS = 3;
function ReportComment({ text }: { text: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const long =
    text.length > COMMENT_PREVIEW_CHARS ||
    text.split("\n").length > COMMENT_PREVIEW_LINES;
  return (
    <li className="flex min-w-0 flex-col gap-1 rounded-md bg-muted/50 px-2.5 py-2">
      <p
        className={cn(
          "whitespace-pre-wrap break-words text-xs",
          long && !open && "line-clamp-4",
        )}
      >
        {text}
      </p>
      {long && (
        <Button
          variant="link"
          size="xs"
          className="h-auto self-start px-0"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? t("收合全文") : t("展開全文")}
        </Button>
      )}
    </li>
  );
}
function CollapsedList({ items }: { items: string[] }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  if (items.length <= LIST_PREVIEW_ITEMS) return <>{items.join("、")}</>;
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <span>
        {(open ? items : items.slice(0, LIST_PREVIEW_ITEMS)).join("、")}
      </span>
      <Button
        variant="link"
        size="xs"
        className="h-auto px-0"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {open
          ? t("收合")
          : `${t("顯示全部")} (${items.length})`}
      </Button>
    </span>
  );
}
function CopyIp({ ip }: { ip: string }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <Button
      variant="ghost"
      size="icon-xs"
      aria-label={copied ? t("已複製") : `${t("複製 IP")} ${ip}`}
      title={copied ? t("已複製") : t("複製 IP")}
      onClick={() =>
        void navigator.clipboard?.writeText(ip).then(
          () => setCopied(true),
          () => {},
        )
      }
    >
      {copied ? <Check /> : <Copy />}
    </Button>
  );
}
function Facts({ items }: { items: [string, ReactNode, number?][] }) {
  const { t } = useI18n();
  return (
    <dl className="facts">
      {items.map(([label, value, confidence]) => (
        <Fragment key={label}>
          <dt>{label}</dt>
          <dd>
            {value == null || value === "" ? "—" : value}
            {confidence != null && (
              <span
                className="ml-2 text-xs"
                data-confidence={confidenceBand(confidence)}
              >
                {t("信心")} {confidence}
              </span>
            )}
          </dd>
        </Fragment>
      ))}
    </dl>
  );
}
function RadarBody({ data: d }: { data: LookupResult }) {
  const { t, locale } = useI18n();
  const detected = Object.entries(d.classifications ?? {})
    .filter(([, c]) => c.detected)
    .sort((a, b) => b[1].confidence - a[1].confidence);
  const vendors = scannerVendors(d);
  return (
    <div className="flex flex-col gap-3">
      <h4 className="text-sm font-medium">{t("威脅分類")}</h4>
      {detected.length ? (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-muted-foreground">
            {Object.keys(d.classifications ?? {}).length} {t("組分類 ·")}{" "}
            {detected.length} {t("命中")}
          </p>
          <ScrollArea className="w-full min-w-0" aria-label={t("威脅分類")}>
            <div className="flex w-max gap-1 pb-3">
              {detected.map(([key, c]) => (
                <Badge
                  key={key}
                  variant="outline"
                  data-tone={
                    c.verdict === "malicious"
                      ? "danger"
                      : c.verdict === "suspicious"
                        ? "warning"
                        : undefined
                  }
                >
                  {t(classLabel(key))} {c.confidence}
                </Badge>
              ))}
              {vendors.map((label) => (
                <Badge key={label} variant="outline">
                  {label}
                </Badge>
              ))}
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
          {detected
            .filter(([, c]) => c.malware_names?.length)
            .map(([key, c]) => (
              <p
                key={key}
                className="break-words text-xs text-muted-foreground"
              >
                {t(classLabel(key))} · {t("惡意軟體：")}
                {c.malware_names!.join("、")}
              </p>
            ))}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          {Object.keys(d.classifications ?? {}).length} {t("組分類 · 0 命中")}
        </p>
      )}
      <section className="flex flex-col gap-2">
        <h4 className="text-sm font-medium">{t("網路資訊")}</h4>
        <Facts
          items={[
            [t("業者"), d.as_name?.value, d.as_name?.confidence],
            [t("IP 範圍"), d.ip_range?.value, d.ip_range?.confidence],
          ]}
        />
      </section>
      <section className="flex flex-col gap-2">
        <h4 className="text-sm font-medium">{t("地理位置")}</h4>
        <Facts
          items={[
            [
              t("地區"),
              countryLabel(d.country?.value, locale),
              d.country?.confidence,
            ],
            [
              t("城市"),
              d.city?.value && d.city.value !== "N/A"
                ? `${d.city.value}${d.city_zh && d.city_zh !== d.city.value ? `（${d.city_zh}）` : ""}`
                : undefined,
              d.city?.confidence,
            ],
          ]}
        />
      </section>
    </div>
  );
}
function AbuseBody({ data: a }: { data: AbuseSection }) {
  const { t, locale } = useI18n();
  return (
    <div className="flex flex-col gap-3">
      <Progress
        className="w-full [&_[data-slot=progress-track]]:h-2"
        data-tone={abuseScoreBand(a.score)}
        value={a.score}
        max={100}
        aria-label={t("AbuseIPDB 分數")}
        aria-valuetext={`${a.score}/100`}
      />
      <Facts
        items={[
          [t("地區"), countryLabel(a.countryCode, locale)],
          ["ISP", a.isp],
          [t("用途"), a.usageType],
          ...(a.domain?.trim()
            ? [[t("網域"), a.domain.trim()] as [string, ReactNode]]
            : []),
          ...(a.hostnames?.some((name) => name.trim())
            ? [
                [
                  t("主機名稱"),
                  <CollapsedList
                    items={a.hostnames
                      .map((name) => name.trim())
                      .filter(Boolean)}
                  />,
                ] as [string, ReactNode],
              ]
            : []),

          [t("舉報次數"), a.totalReports],
          [t("舉報人數"), a.numDistinctUsers],
          [t("最後舉報"), a.lastReportedAt?.slice(0, 10)],
        ]}
      />
      {a.isTor === true && <Facts items={[[t("Tor 出口"), t("是")]]} />}
      {a.recentComments.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-muted-foreground">
            {t("最近舉報摘要（")}
            {a.recentComments.length}）
          </p>
          <ul className="flex flex-col gap-2">
            {a.recentComments.map((comment, i) => (
              <ReportComment key={i} text={comment} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
export function FullResult({
  row,
  embedded = false,
}: {
  row: Row;
  /** Inside a result card: no nested card, repeated IP or duplicate notices. */
  embedded?: boolean;
}) {
  const { t, locale } = useI18n();
  const r = resultOf(row);
  const queried = row.queriedAt
    ? new Date(row.queriedAt).toLocaleString(locale)
    : t("尚未完成");
  const body = (
    <>
      {!embedded && <Messages row={row} />}
      {r.legacy && (
          <Facts
            items={[
              [
                t("Radar 判定"),
                row.verdict
                  ? t(verdictLabels[row.verdict] || row.verdict)
                  : undefined,
              ],
              [t("AbuseIPDB 分數"), row.score],
              [t("業者"), row.isp],
              [t("地區"), countryLabel(row.country, locale)],
              [t("城市"), row.city],
            ]}
          />
        )}
        <div className="detail-sources">
          {[...(row.sections ?? [])]
            .sort(
              (a, b) =>
                Number(a.sourceId !== "abuseipdb") -
                Number(b.sourceId !== "abuseipdb"),
            )
            .map((s) => (
              <section
                key={s.sourceId}
                className="flex min-w-0 flex-col gap-3 rounded-lg border p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-medium">
                    {s.sourceId === "ipradar" ? "IP Radar" : "AbuseIPDB"}
                  </h3>
                  {s.status === "ok" ? (
                    s.sourceId === "ipradar" && r.radar ? (
                      <Verdict
                        code={
                          r.radar.is_reserved
                            ? "reserved"
                            : r.radar.threat?.verdict || "none"
                        }
                        value={r.radar.threat?.confidence}
                      />
                    ) : r.abuse ? (
                      <Badge
                        variant="outline"
                        data-tone={abuseScoreBand(r.abuse.score)}
                      >
                        {r.abuse.score}/100
                        {r.abuse.isWhitelisted === true
                          ? ` ${t("白名單")}`
                          : ""}
                      </Badge>
                    ) : null
                  ) : (
                    <Badge variant="destructive">
                      {s.status === "needs-key"
                        ? t("尚未設定 API Key")
                        : s.status === "warming"
                          ? t("預熱中")
                          : t("查詢失敗")}
                    </Badge>
                  )}
                </div>
                {s.status === "ok" &&
                  (s.sourceId === "ipradar" && r.radar ? (
                    <RadarBody data={r.radar} />
                  ) : r.abuse ? (
                    <AbuseBody data={r.abuse} />
                  ) : null)}
                {s.status === "error" && s.error?.retryAfter != null && (
                  <p className="text-xs text-muted-foreground">
                    {t("建議")} {s.error.retryAfter} {t("秒後重試")}
                  </p>
                )}
              </section>
            ))}
        </div>
    </>
  );
  if (embedded)
    return (
      <div className="flex flex-col gap-3 border-t pt-3">
        <p className="text-xs text-muted-foreground">
          {t("來源詳情")} · {queried}
        </p>
        {body}
      </div>
    );
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("來源詳情")}</CardTitle>
        <CardDescription>
          {row.ip} · {queried}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">{body}</CardContent>
    </Card>
  );
}
function ResultItem({
  row,
  checked,
  onSelect,
}: {
  row: Row;
  checked?: boolean;
  onSelect?: (checked: boolean) => void;
}) {
  const { t, locale } = useI18n();
  const [expanded, setExpanded] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const collapseFromBottom = () => {
    setExpanded(false);
    // Long details push the card header off-screen; bring it back after closing.
    requestAnimationFrame(() => {
      const card = cardRef.current;
      if (card && card.getBoundingClientRect().top < 0)
        card.scrollIntoView({ block: "start", behavior: "instant" });
    });
  };

  const r = resultOf(row);
  const score = r.abuse?.score ?? row.score;
  const country =
    countryLabel(r.country, locale) ||
    (r.countryDisagreed ? t("地區分歧") : t("地區未知"));
  return (
    <Card
      ref={cardRef}
      size="sm"
      className={
        checked !== undefined || row.status === "done" || !!row.sections?.length
          ? "cursor-pointer"
          : undefined
      }
      data-selected={checked || undefined}
      onClick={(event) => {
        if (
          (event.target as HTMLElement).closest(
            'button, input, a, [role="checkbox"], [data-slot="scroll-area"], [data-slot="collapsible-content"]',
          )
        )
          return;
        if (window.getSelection()?.toString()) return;
        if (checked !== undefined) onSelect?.(!checked);
        else if (row.status === "done" || !!row.sections?.length)
          setExpanded((open) => !open);
      }}
    >
      <CardHeader>
        <CardTitle>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2 font-mono">
              {checked !== undefined && (
                <Checkbox
                  aria-label={`${t("勾選 IP")} ${row.ip}`}
                  checked={checked}
                  onCheckedChange={onSelect}
                />
              )}
              {row.ip}
              <CopyIp ip={row.ip} />
            </span>
            {(row.status === "done" || !!row.sections?.length) && (
              <div className="flex shrink-0 items-center gap-1">
                <Badge
                  variant="outline"
                  data-tone={score == null ? undefined : abuseScoreBand(score)}
                >
                  AbuseIPDB：{score == null ? "—" : `${score}/100`}
                  {r.abuse?.isWhitelisted === true ? ` ${t("白名單")}` : ""}
                </Badge>
                {r.radar && (
                  <Verdict
                    prefix="IP Radar："
                    code={
                      r.radar.is_reserved
                        ? "reserved"
                        : r.radar.threat?.verdict || "none"
                    }
                    value={r.radar.threat?.confidence}
                  />
                )}
              </div>
            )}
          </div>
        </CardTitle>
        <CardDescription>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {[country, r.radar?.city?.value || row.city]
                .filter(Boolean)
                .join(" · ")}
            </span>
            {row.status === "pending" ? (
              <Badge variant="secondary">{t("等待查詢…")}</Badge>
            ) : r.legacy ? (
              <Badge variant="outline">{t("舊版摘要")}</Badge>
            ) : (
              <Verdict code={r.code} value={r.value} />
            )}
          </div>
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <InfoBadges row={row} />
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            {row.isp || t("業者未知")}
            {row.asn != null ? ` · AS${row.asn}` : ""}
          </span>
          {row.reports != null && (
            <span>
              {row.reports} {t("次舉報")}
              {r.abuse ? ` · ${r.abuse.numDistinctUsers} ${t("人")}` : ""}
            </span>
          )}
        </div>
        {(row.errors.length > 0 || r.legacy) && <Messages row={row} />}
        {(row.status === "done" || !!row.sections?.length) && (
          <Collapsible
            open={expanded}
            onOpenChange={setExpanded}
            className="flex flex-col gap-3"
          >
            <CollapsibleTrigger
              render={<Button variant="ghost" size="sm" className="self-end" />}
            >
              {expanded ? t("收起詳情") : t("查看詳情")}
              {expanded ? (
                <ChevronUp data-icon="inline-end" />
              ) : (
                <ChevronDown data-icon="inline-end" />
              )}
            </CollapsibleTrigger>
            <CollapsibleContent className="flex flex-col gap-3">
              <FullResult row={row} embedded />
              <Button
                variant="ghost"
                size="sm"
                className="self-end"
                onClick={collapseFromBottom}
              >
                {t("收起詳情")}
                <ChevronUp data-icon="inline-end" />
              </Button>
            </CollapsibleContent>
          </Collapsible>
        )}
      </CardContent>
    </Card>
  );
}
export function Results({
  rows,
  selected,
  onSelect,
}: {
  rows: Row[];
  selected?: ReadonlySet<string>;
  onSelect?: (ip: string, checked: boolean) => void;
}) {
  const { t } = useI18n();
  if (!rows.length)
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Radar />
          </EmptyMedia>
          <EmptyTitle>{t("尚無結果")}</EmptyTitle>
          <EmptyDescription>
            {t("貼上 IP 清單開始查詢，或調整紀錄篩選條件。")}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  return (
    <div className="flex flex-col gap-3">
      {rows.map((row, i) => (
        <ResultItem
          key={`${row.ip}-${i}`}
          row={row}
          checked={selected ? selected.has(row.ip) : undefined}
          onSelect={(checked) => onSelect?.(row.ip, checked)}
        />
      ))}
    </div>
  );
}
