import { isExtension, send } from "./client";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationPrevious,
  PaginationNext,
} from "@/components/ui/pagination";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  ClipboardCopy,
  Download,
  SlidersHorizontal,
  Undo2,
} from "lucide-react";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldError,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ChoiceSelect, ChoiceOption } from "@/components/ui/choice-select";
import { Results } from "./ResultView";
import { useI18n } from "./i18n";
import { downloadCsv } from "./csv";
import type { Batch } from "./model";
import { countryLabel, resultOf, verdictLabels } from "./result-model";
import {
  PAGE_SIZE,
  batchFinished,
  queriedRows,
  emptyFilters,
  filterResults,
  sortResults,
  toggleSelection,
  validScoreFilter,
  type ResultFilters,
  type ResultSort,
  type ScoreOperator,
} from "./result-controls";
export function QueryExport({ batch }: { batch?: Batch }) {
  const { t, locale, errorText } = useI18n();
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const finished = batchFinished(batch);
  const running = !!batch?.rows.length && !batch.cancelled && !finished;
  const completed = queriedRows(batch);
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {running && (
        <Button
          size="sm"
          variant="outline"
          disabled={exporting || !completed.length}
          onClick={async () => {
            if (!running || !batch) return;
            setExporting(true);
            setExportError("");
            try {
              const snapshot = isExtension
                ? (await send("snapshot", { id: batch.id })).batches.find(
                    (item) => item.id === batch.id,
                  )
                : batch;
              const rows = queriedRows(snapshot);
              if (rows.length) downloadCsv(rows, locale);
            } catch (e) {
              setExportError(e instanceof Error ? e.message : t("操作失敗"));
            } finally {
              setExporting(false);
            }
          }}
        >
          <Download data-icon="inline-start" />
          {t("導出已查詢")} ({completed.length})
        </Button>
      )}
      {exportError && (
        <p role="alert" className="text-xs text-destructive">
          {errorText(exportError)}
        </p>
      )}
      <Button
        size="sm"
        variant="ghost"
        disabled={!finished}
        onClick={() => {
          if (finished) downloadCsv(batch!.rows, locale);
        }}
      >
        <Download data-icon="inline-start" />
        {t("匯出 CSV")}
      </Button>
    </div>
  );
}
export function PageControls({
  page,
  count,
  onChange,
  unit = "IP",
}: {
  page: number;
  count: number;
  unit?: string;
  onChange: (page: number) => void;
}) {
  const { t } = useI18n();
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  return (
    <Pagination aria-label={t("結果分頁")}>
      <PaginationContent className="w-full justify-between">
        <PaginationItem>
          <PaginationPrevious
            href="#"
            text={t("上一頁")}
            aria-label={t("上一頁")}
            aria-disabled={page === 0}
            tabIndex={page === 0 ? -1 : 0}
            className={
              page === 0 ? "pointer-events-none opacity-50" : undefined
            }
            onClick={(e) => {
              e.preventDefault();
              if (page > 0) onChange(page - 1);
            }}
          />
        </PaginationItem>
        <PaginationItem>
          <span className="text-xs text-muted-foreground">
            {page + 1} / {pages} · {count} {unit}
          </span>
        </PaginationItem>
        <PaginationItem>
          <PaginationNext
            href="#"
            text={t("下一頁")}
            aria-label={t("下一頁")}
            aria-disabled={page + 1 >= pages}
            tabIndex={page + 1 >= pages ? -1 : 0}
            className={
              page + 1 >= pages ? "pointer-events-none opacity-50" : undefined
            }
            onClick={(e) => {
              e.preventDefault();
              if (page + 1 < pages) onChange(page + 1);
            }}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
/**
 * Icon actions for the IPs a history view currently targets: the ticked IPs
 * while selecting, otherwise the filtered rows. Drawn beside the batch's
 * delete icon rather than in the toolbar.
 */
export function BatchIpActions({
  ips,
  selecting,
  disabled = false,
  onRequery,
}: {
  ips: string[];
  selecting: boolean;
  disabled?: boolean;
  onRequery?: (ips: string[]) => void;
}) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);
  const off = disabled || !ips.length;
  const count = ` (${ips.length})`;
  const copyLabel = copied
    ? t("已複製") + count
    : t(
        selecting ? "複製已勾選的 IP，一行一個" : "複製篩選結果的 IP，一行一個",
      ) + count;
  const requeryLabel =
    t(selecting ? "把已勾選的 IP 帶回查詢頁" : "把篩選結果的 IP 帶回查詢頁") +
    count;
  return (
    <TooltipProvider>
      {onRequery && (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={t("帶回查詢") + count}
                disabled={off}
                onClick={() => onRequery(ips)}
              />
            }
          >
            <Undo2 />
          </TooltipTrigger>
          <TooltipContent>{requeryLabel}</TooltipContent>
        </Tooltip>
      )}
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label={t(copied ? "已複製" : "複製 IP") + count}
              disabled={off}
              onClick={() =>
                void navigator.clipboard?.writeText(ips.join("\n")).then(
                  () => setCopied(true),
                  () => {},
                )
              }
            />
          }
        >
          {copied ? <Check /> : <ClipboardCopy />}
        </TooltipTrigger>
        <TooltipContent>{copyLabel}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
export function ResultPanel({
  batch,
  history = false,
  scrollTargetId,
  onRequery,
  actionSlot,
  actionsDisabled = false,
}: {
  batch?: Batch;
  history?: boolean;
  scrollTargetId?: string;
  /** History only: send the targeted IPs back to the query tab. */
  onRequery?: (ips: string[]) => void;
  /** History only: where the copy / re-query icons are drawn (the batch row). */
  actionSlot?: HTMLElement | null;
  actionsDisabled?: boolean;
}) {
  const { t, locale } = useI18n();
  const id = useId();
  const resultsRef = useRef<HTMLElement>(null);
  const scrollAfterPageChange = useRef(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [page, setPage] = useState(0);
  useEffect(() => {
    if (!scrollAfterPageChange.current) return;
    scrollAfterPageChange.current = false;
    const target =
      (scrollTargetId && document.getElementById(scrollTargetId)) ||
      resultsRef.current;
    target?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [page, scrollTargetId]);
  const [filters, setFilters] = useState<ResultFilters>({ ...emptyFilters });
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [sort, setSort] = useState<ResultSort>("original");
  const filterCount = [
    filters.text.trim(),
    filters.country,
    filters.verdict,
    filters.operator !== "any",
    sort !== "original",
  ].filter(Boolean).length;
  const rows = batch?.rows ?? [];
  const filtered = history
    ? sortResults(filterResults(rows, filters, locale), sort)
    : rows;
  const valid = !history || validScoreFilter(filters);
  const finished = batchFinished(batch);
  const safePage = Math.min(
    page,
    Math.max(0, Math.ceil(filtered.length / PAGE_SIZE) - 1),
  );
  const visible = filtered.slice(
    safePage * PAGE_SIZE,
    (safePage + 1) * PAGE_SIZE,
  );
  const chosen = rows.filter((row) => selected.has(row.ip));
  const hidden = chosen.filter(
    (row) => !filtered.some((item) => item.ip === row.ip),
  ).length;
  // Copy / re-run act on the ticked IPs while selecting, else on the filter.
  const targets = selecting ? chosen : filtered;
  const countries = [
    ...new Set(
      rows
        .map((row) => resultOf(row).country)
        .filter((code): code is string => !!code),
    ),
  ].sort();
  function update(patch: Partial<ResultFilters>) {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(0);
  }
  return (
    <section
      ref={resultsRef}
      className="flex scroll-mt-3 flex-col gap-3"
      aria-label={t(history ? "紀錄結果" : "查詢結果")}
    >
      {history && (
        <div className="flex flex-wrap items-center gap-2">
          <Popover open={filterOpen} onOpenChange={setFilterOpen}>
            <PopoverTrigger render={<Button size="sm" variant="outline" />}>
              <SlidersHorizontal data-icon="inline-start" />
              {t("篩選與排序")}
              {filterCount > 0 ? ` (${filterCount})` : ""}
            </PopoverTrigger>
            <PopoverContent
              align="start"
              className="w-[min(420px,calc(100vw-32px))] max-h-[min(480px,calc(100dvh-48px))] overflow-y-auto p-4"
            >
              <PopoverHeader>
                <PopoverTitle>{t("篩選與排序")}</PopoverTitle>
              </PopoverHeader>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor={`${id}-sort`}>{t("排序")}</FieldLabel>
                  <ChoiceSelect
                    id={`${id}-sort`}
                    value={sort}
                    onValueChange={(value) => {
                      setSort(value as ResultSort);
                      setPage(0);
                    }}
                  >
                    {(
                      [
                        ["original", "原始順序"],
                        ["score-desc", "AbuseIPDB 分數高 → 低"],
                        ["score-asc", "AbuseIPDB 分數低 → 高"],
                        ["verdict", "判定（惡意優先）"],
                      ] as const
                    ).map(([value, label]) => (
                      <ChoiceOption key={value} value={value}>
                        {t(label)}
                      </ChoiceOption>
                    ))}
                  </ChoiceSelect>
                </Field>
                <Field>
                  <FieldLabel htmlFor={`${id}-search`}>
                    {t("篩選紀錄")}
                  </FieldLabel>
                  <Input
                    id={`${id}-search`}
                    value={filters.text}
                    placeholder={t("搜尋 IP、地區或 ISP…")}
                    onChange={(e) => update({ text: e.target.value })}
                  />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field>
                    <FieldLabel htmlFor={`${id}-country`}>
                      {t("地區")}
                    </FieldLabel>
                    <ChoiceSelect
                      id={`${id}-country`}
                      value={filters.country}
                      onValueChange={(value) => update({ country: value })}
                    >
                      <ChoiceOption value="">{t("全部")}</ChoiceOption>
                      <ChoiceOption value="disagreed">
                        {t("地區分歧")}
                      </ChoiceOption>
                      {countries.map((code) => (
                        <ChoiceOption key={code} value={code}>
                          {countryLabel(code, locale)}
                        </ChoiceOption>
                      ))}
                    </ChoiceSelect>
                  </Field>
                  <Field>
                    <FieldLabel htmlFor={`${id}-verdict`}>
                      {t("總判定")}
                    </FieldLabel>
                    <ChoiceSelect
                      id={`${id}-verdict`}
                      value={filters.verdict}
                      onValueChange={(value) => update({ verdict: value })}
                    >
                      <ChoiceOption value="">{t("全部")}</ChoiceOption>
                      {Object.entries(verdictLabels).map(([code, label]) => (
                        <ChoiceOption key={code} value={code}>
                          {t(label)}
                        </ChoiceOption>
                      ))}
                    </ChoiceSelect>
                  </Field>
                </div>
                <div className="flex flex-wrap items-end gap-2">
                  <Field className="min-w-40 flex-1">
                    <FieldLabel htmlFor={`${id}-operator`}>
                      {t("AbuseIPDB 分數")}
                    </FieldLabel>
                    <ChoiceSelect
                      id={`${id}-operator`}
                      value={filters.operator}
                      onValueChange={(value) =>
                        update({ operator: value as ScoreOperator })
                      }
                    >
                      {(
                        [
                          ["any", "不限分數"],
                          ["gt", "大於 >"],
                          ["gte", "大於或等於 ≥"],
                          ["lt", "小於 <"],
                          ["lte", "小於或等於 ≤"],
                          ["eq", "等於 ="],
                          ["between", "介於（含邊界）"],
                          ["missing", "沒有分數"],
                        ] as const
                      ).map(([value, label]) => (
                        <ChoiceOption key={value} value={value}>
                          {t(label)}
                        </ChoiceOption>
                      ))}
                    </ChoiceSelect>
                  </Field>
                  {!["any", "missing"].includes(filters.operator) && (
                    <Field className="w-40" data-invalid={!valid}>
                      <FieldLabel htmlFor={`${id}-score`}>
                        {t("分數")}
                      </FieldLabel>
                      <Input
                        type="text"
                        inputMode="numeric"
                        id={`${id}-score`}
                        value={filters.score}
                        aria-invalid={!valid}
                        onChange={(e) => update({ score: e.target.value })}
                      />
                    </Field>
                  )}
                  {filters.operator === "between" && (
                    <Field className="w-40" data-invalid={!valid}>
                      <FieldLabel htmlFor={`${id}-upper`}>
                        {t("上限")}
                      </FieldLabel>
                      <Input
                        type="text"
                        inputMode="numeric"
                        id={`${id}-upper`}
                        value={filters.upper}
                        aria-invalid={!valid}
                        onChange={(e) => update({ upper: e.target.value })}
                      />
                    </Field>
                  )}
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => {
                      setFilters({ ...emptyFilters });
                      setSort("original");
                      setPage(0);
                    }}
                  >
                    {t("重置篩選")}
                  </Button>
                </div>
                {!valid && (
                  <FieldError>
                    {t("請輸入 0–100 的有效分數，上限不可低於下限。")}
                  </FieldError>
                )}
              </FieldGroup>
              <Button
                size="sm"
                className="self-end"
                onClick={() => setFilterOpen(false)}
              >
                {t("完成篩選")}
              </Button>
            </PopoverContent>
          </Popover>
          <Button
            size="sm"
            variant="outline"
            disabled={!finished || !valid || !filtered.length}
            onClick={() => {
              if (finished && valid) downloadCsv(filtered, locale);
            }}
          >
            {t("匯出篩選結果")} ({filtered.length})
          </Button>
          {!selecting ? (
            <Button
              size="sm"
              variant="default"
              disabled={!rows.length}
              onClick={() => setSelecting(true)}
            >
              {t("開始勾選")}
            </Button>
          ) : (
            <>
              <Button
                size="sm"
                variant="outline"
                disabled={!finished || !chosen.length}
                onClick={() => {
                  if (finished) downloadCsv(chosen, locale);
                }}
              >
                {t("匯出已勾選")} ({chosen.length})
              </Button>
              <Button
                size="sm"
                variant="default"
                onClick={() =>
                  setSelected((previous) => {
                    const next = new Set(previous);
                    visible.forEach((row) => next.add(row.ip));
                    return next;
                  })
                }
                disabled={!visible.length}
              >
                {t("勾選本頁")}
              </Button>
              <Button
                size="sm"
                variant="default"
                onClick={() => setSelected(new Set())}
                disabled={!chosen.length}
              >
                {t("重置勾選")}
              </Button>
              <Button
                size="sm"
                variant="default"
                onClick={() => {
                  setSelected(new Set());
                  setSelecting(false);
                }}
              >
                {t("取消勾選")}
              </Button>
            </>
          )}
        </div>
      )}
      {history &&
        actionSlot &&
        createPortal(
          <BatchIpActions
            ips={[...new Set(targets.map((row) => row.ip))]}
            selecting={selecting}
            disabled={actionsDisabled || !valid}
            onRequery={onRequery}
          />,
          actionSlot,
        )}
      {history && selecting && (
        <p role="status" className="text-xs text-muted-foreground">
          {t("已勾選")} {chosen.length} · {t("篩選外已勾選")} {hidden} ·{" "}
          {t("勾選跨頁保留，匯出已勾選包含篩選外項目。")}
        </p>
      )}
      {!finished && rows.length > 0 && (
        <p role="status" className="text-xs text-muted-foreground">
          {t(
            history
              ? "查詢完成後才能匯出 CSV。"
              : "查詢中可導出目前已取得的資料；未完成來源留空，查詢繼續進行。",
          )}
        </p>
      )}
      <Results
        rows={visible}
        selected={history && selecting ? selected : undefined}
        onSelect={(ip, checked) =>
          setSelected((previous) => toggleSelection(previous, ip, checked))
        }
      />
      {filtered.length > 0 && (
        <PageControls
          page={safePage}
          count={filtered.length}
          onChange={(nextPage) => {
            scrollAfterPageChange.current = true;
            setPage(nextPage);
          }}
        />
      )}
    </section>
  );
}
