/**
 * GuidanceCard: the top 1 to 3 actions, each with a "why" disclosure.
 * AI-free: every suggestion comes from the content action rules.
 *
 * The card is height-constrained on the one-screen dashboard, so its body
 * scrolls inside the card. The page itself never scrolls.
 */
import { content } from '../content';
import type { DayEvaluation } from '../engine';
import { guidanceActionIds } from './guidanceActions';
import { Card } from './Card';

export interface GuidanceCardProps {
  evaluation: DayEvaluation;
}

export function GuidanceCard({ evaluation }: GuidanceCardProps) {
  const abnormal = evaluation.indicators.filter((i) => i.status > 0).map((i) => i.metric);
  const rules = content.actionRules.filter((rule) =>
    rule.indicators.some((m) => abnormal.includes(m)),
  );
  const ids = guidanceActionIds(evaluation);
  const actions = ids.map((id) => content.actions[id]).filter(Boolean);

  return (
    <Card title="Guidance" className="card--fill">
      <div className="card__scroll" tabIndex={0} role="region" aria-label="Guidance actions">
        {actions.length === 0 ? (
          <p className="empty">
            Nothing needs attention today. Keep your routine: exercise, sleep and hydration.
          </p>
        ) : (
          <ul className="guidance-list">
            {actions.map((action) => {
              const rule = rules.find((r) => r.actions.includes(action!.id));
              return (
                <li key={action!.id} className="guidance-item">
                  <p className="guidance-item__title">{action!.title}</p>
                  <p className="guidance-item__detail">{action!.detail}</p>
                  {rule ? (
                    <details className="why guidance-item__why">
                      <summary>Why this?</summary>
                      <div>
                        Suggested because of: {rule.when.toLowerCase()}. This is decision support,
                        not a diagnosis. If you are unsure, contact the flight surgeon.
                      </div>
                    </details>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Card>
  );
}
