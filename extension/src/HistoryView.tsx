import { summarizeBatch, summaryProgress } from "./progress";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "@/components/ui/tooltip";
import { Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { ChoiceSelect, ChoiceOption } from "@/components/ui/choice-select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { useI18n } from "./i18n";
import type { Batch, BatchSummary } from "./model";
import { PAGE_SIZE, batchFinished, toggleSelection } from "./result-controls";
// The last history detail outlives remounts, so returning to the history tab
// paints it at once instead of flashing an empty, loading panel. Only one
// batch is retained; it is replaced when another batch is opened.
let retainedDetail: Batch | undefined;
const LOADING_HINT_DELAY_MS = 200;
import { PageControls, ResultPanel } from "./ResultPanel";
export function HistoryView({
  batches = [],
  summaries,
  loadBatch,
  onDelete,
  management = false,
  onDone,
  latest,
  selectedId,
  onSelectedChange,
  onRequery,
}: {
  batches?: Batch[];
  summaries?: BatchSummary[];
  loadBatch?: (id: string) => Promise<Batch | undefined>;
  /** The page already holds the newest batch; reuse it instead of reloading. */
  latest?: Batch;
  /** Selection owned by the page, so it survives switching tabs. */
  selectedId?: string;
  onSelectedChange?: (id: string) => void;
  /** Send IPs back to the query tab. */
  onRequery?: (ips: string[]) => void;
  management?: boolean;
  onDone?: () => void;
  onDelete: (ids: string[]) => Promise<void>;
}) {
  const { t, locale, errorText } = useI18n();
  const [ownBatchId, setOwnBatchId] = useState("");
  const batchId = selectedId ?? ownBatchId;
  const setBatchId = onSelectedChange ?? setOwnBatchId;
  const managing = management;
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirm, setConfirm] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(0);
  const [actionSlot, setActionSlot] = useState<HTMLElement | null>(null);
  const completed = (summaries ?? batches.map(summarizeBatch)).filter(
    (b) => b.finished,
  );
  const current =
    completed.find((batch) => batch.id === batchId) || completed[0];
  const chosen = completed.filter((batch) => selected.has(batch.id));
  const safePage = Math.min(
    page,
    Math.max(0, Math.ceil(completed.length / PAGE_SIZE) - 1),
  );
  const currentId = current?.id;
  const ready = (id?: string) =>
    !management && id
      ? latest?.id === id && batchFinished(latest)
        ? latest
        : retainedDetail?.id === id
          ? retainedDetail
          : undefined
      : undefined;
  const [detail, setDetail] = useState<Batch | undefined>(() =>
    ready(currentId),
  );
  const [loadError, setLoadError] = useState("");
  useEffect(() => {
    let cancelled = false;
    setLoadError("");
    if (management || !currentId) setDetail(undefined);
    const known = ready(currentId);
    if (known) {
      setDetail(known);
      if (known !== latest) retainedDetail = known;
    } else if (!management && currentId && loadBatch) {
      void loadBatch(currentId)
        .then((batch) => {
          if (!cancelled) {
            setDetail(batch);
            retainedDetail = batch;
            if (!batch) setLoadError("找不到此批次");
          }
        })
        .catch((e) => {
          if (!cancelled) {
            setDetail(undefined);
            setLoadError(e instanceof Error ? e.message : "操作失敗");
          }
        });
    }
    return () => {
      cancelled = true;
    };
    // `latest` only matters once it finishes; avoid reloading on every update.
  }, [currentId, loadBatch, management, latest?.id, batchFinished(latest)]);
  const displayed = loadBatch
    ? completed.some((batch) => batch.id === detail?.id)
      ? detail
      : undefined
    : batches.find((b) => b.id === currentId);
  const loading =
    !!loadBatch && !!currentId && detail?.id !== currentId && !loadError;
  // Fast loads swap content without flashing a loading badge.
  const [loadingHint, setLoadingHint] = useState(false);
  useEffect(() => {
    setLoadingHint(false);
    if (!loading) return;
    const timer = setTimeout(() => setLoadingHint(true), LOADING_HINT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [loading]);
  // Drop a deleted batch so it is not shown again on the next visit.
  if (
    retainedDetail &&
    !completed.some((batch) => batch.id === retainedDetail!.id)
  )
    retainedDetail = undefined;
  const label = (batch: BatchSummary) => {
    const description =
      batch.createdAt != null
        ? `${new Date(batch.createdAt).toLocaleString(locale)} · ${batch.total} IP`
        : `${t("舊紀錄")} · ${batch.id.slice(0, 8)} · ${t("選取後載入摘要")}`;
    return `${description}${batch.cancelled ? ` · ${t("已停止")}` : ""}`;
  };
  async function remove() {
    if (!confirm) return;
    setBusy(true);
    setError("");
    try {
      await onDelete(confirm);
      setSelected(new Set());
      setConfirm(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("操作失敗"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-col gap-4">
      {management && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button size="sm" disabled={busy} onClick={onDone}>
            {t("完成管理")}
          </Button>
        </div>
      )}
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{errorText(error)}</AlertDescription>
        </Alert>
      )}
      {managing ? (
        <Card>
          <CardHeader>
            <CardTitle>{t("管理批次")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <FieldGroup>
              {completed
                .slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE)
                .map((batch) => (
                  <Field key={batch.id} orientation="horizontal">
                    <Checkbox
                      id={`batch-delete-${batch.id}`}
                      disabled={busy || !!confirm}
                      checked={selected.has(batch.id)}
                      onCheckedChange={(checked) =>
                        setSelected((previous) =>
                          toggleSelection(previous, batch.id, checked),
                        )
                      }
                    />
                    <FieldLabel htmlFor={`batch-delete-${batch.id}`}>
                      {label(batch)} · {summaryProgress(batch, t, true)}
                    </FieldLabel>
                  </Field>
                ))}
            </FieldGroup>
            <PageControls
              page={safePage}
              count={completed.length}
              unit={t("批次")}
              onChange={setPage}
            />
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="ghost"
                disabled={busy || !!confirm}
                onClick={() =>
                  setSelected(new Set(completed.map((batch) => batch.id)))
                }
              >
                {t("勾選全部批次")}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={busy || !!confirm}
                onClick={() => setSelected(new Set())}
              >
                {t("重置勾選")}
              </Button>
              <Button
                size="sm"
                variant="destructive"
                disabled={busy || !chosen.length || !!confirm}
                onClick={() => setConfirm(chosen.map((batch) => batch.id))}
              >
                {t("刪除已勾選批次")} ({chosen.length})
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : !management ? (
        <>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="batch">{t("查詢批次")}</FieldLabel>
              <ChoiceSelect
                id="batch"
                maxVisibleItems={5}
                value={current?.id || ""}
                onValueChange={(value) => {
                  setBatchId(value);
                  setConfirm(null);
                }}
              >
                {!completed.length && (
                  <ChoiceOption value="" disabled>
                    {t("尚無紀錄")}
                  </ChoiceOption>
                )}
                {completed.map((batch) => (
                  <ChoiceOption key={batch.id} value={batch.id}>
                    {label(batch)}
                  </ChoiceOption>
                ))}
              </ChoiceSelect>
            </Field>
          </FieldGroup>
          <div className="flex items-center justify-between gap-3">
            <p
              className="min-w-0 flex-1 text-xs text-muted-foreground"
              role="status"
            >
              {current && (
                <>
                  {current.cancelled ? t("已停止") + " · " : ""}
                  {summaryProgress(current, t, true)}
                </>
              )}
            </p>
            <div className="flex shrink-0 items-center gap-0.5">
              <div ref={setActionSlot} className="flex items-center gap-0.5" />
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        className="shrink-0"
                        size="icon-sm"
                        variant="ghost"
                        aria-label={t("刪除此批次")}
                        disabled={!current || busy}
                        onClick={() => current && setConfirm([current.id])}
                      />
                    }
                  >
                    <Trash2 />
                  </TooltipTrigger>
                  <TooltipContent>{t("刪除此批次")}</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </div>
        </>
      ) : null}
      {confirm && (
        <Alert>
          <AlertDescription>
            <div className="flex flex-col gap-2">
              <p>
                {t("確認刪除批次，刪除後無法復原。")} ({confirm.length})
              </p>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="destructive"
                  disabled={busy}
                  onClick={() => void remove()}
                >
                  {t("刪除")}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => setConfirm(null)}
                >
                  {t("取消")}
                </Button>
              </div>
            </div>
          </AlertDescription>
        </Alert>
      )}
      {!management && loadError && (
        <Alert variant="destructive">
          <AlertDescription>{errorText(loadError)}</AlertDescription>
        </Alert>
      )}
      {!management && (
        <div className="relative" aria-busy={loading}>
          {loading && loadingHint && (
            <div
              role="status"
              className="absolute right-3 top-3 rounded-md border bg-background px-3 py-2 text-xs shadow-sm"
            >
              {t("載入中…")}
            </div>
          )}
          <div
            inert={loading || undefined}
            className={loading && !displayed ? "min-h-64" : undefined}
          >
            {(!currentId || displayed) && (
              <ResultPanel
                key={displayed?.id || "empty"}
                batch={displayed}
                history
                onRequery={onRequery}
                actionSlot={actionSlot}
                actionsDisabled={loading}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
