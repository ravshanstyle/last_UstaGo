"use client";

import { AdminAction } from "@/components/admin/actions";
import { AdminTable, Td } from "@/components/admin/table";
import { Badge } from "@/components/ui/badge";
import { Stars } from "@/components/ui/stars";
import { useI18n } from "@/lib/i18n/provider";
import { formatDate, fullName } from "@/lib/utils";
import type { AdminReviewRow } from "@/types/database";

/** TZ 3.8: sharhlarni moderatsiya qilish. */
export function AdminReviews({ reviews }: { reviews: AdminReviewRow[] }) {
  const { t, lang } = useI18n();

  return (
    <AdminTable
      headers={[
        t("auth.asCustomer"),
        t("auth.asTasker"),
        t("review.yourRating"),
        t("review.comment"),
        t("admin.registered"),
        "",
      ]}
    >
      {reviews.map((review) => (
        <tr key={review.id} className={review.is_hidden ? "opacity-50" : undefined}>
          <Td className="whitespace-nowrap text-ink">{fullName(review.customer)}</Td>
          <Td className="whitespace-nowrap text-ink-muted">{fullName(review.tasker?.user)}</Td>
          <Td>
            <Stars value={review.rating} size={13} />
          </Td>
          <Td className="max-w-xs">
            <p className="line-clamp-2 text-ink-muted">{review.comment || "—"}</p>
            {review.is_hidden && <Badge className="mt-1">hidden</Badge>}
          </Td>
          <Td className="whitespace-nowrap text-ink-muted">{formatDate(review.created_at, lang)}</Td>
          <Td>
            <AdminAction
              endpoint={`/api/admin/reviews/${review.id}`}
              body={{ is_hidden: !review.is_hidden }}
              label={review.is_hidden ? t("admin.unhide") : t("admin.hide")}
            />
          </Td>
        </tr>
      ))}
    </AdminTable>
  );
}
