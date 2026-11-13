/**
 * ActionsList: today's actions with a complete checkbox.
 *
 * Safety rule: completing an action is optional and never required to keep a
 * streak. Reporting illness never removes progress.
 *
 * The list scrolls inside its own card so the dashboard never grows past the
 * viewport.
 */
import { content } from '../content';
import type { DayEvaluation } from '../engine';
import { Card } from './Card';
import { CheckIcon } from './icons';

export interface ActionsListProps {
  evaluation: DayEvaluation;
  completed: readonly string[];
  onToggle: (actionId: string) => void;
  /** Cap the list on the dashboard; the Actions view shows everything. */
  limit?: number;
  /** Skip actions the guidance card already shows, so nothing is repeated. */
  exclude?: readonly string[];
  /** Show the "completing is optional" note (dashboard only). */
  showNote?: boolean;
}

export function ActionsList({
  evaluation,
  completed,
  onToggle,
  limit,
  exclude = [],
  showNote = true,
}: ActionsListProps) {
  const abnormal = evaluation.indicators.filter((i) => i.status > 0).map((i) => i.metric);
  const rules = content.actionRules.filter((rule) =>
    rule.indicators.some((m) => abnormal.includes(m)),
  );
  const ids = Array.from(new Set(rules.flatMap((r) => r.actions)));
  const all = ids
    .filter((id) => !exclude.includes(id))
    .map((id) => content.actions[id])
    .filter(Boolean);
  const actions = typeof limit === 'number' ? all.slice(0, limit) : all;

  return (
    <Card title="Today's actions" className="card--fill">
      <div className="card__scroll" tabIndex={0} role="region" aria-label="Today's actions">
        {actions.length === 0 ? (
          <p className="empty">No actions suggested today.</p>
        ) : (
          <ul className="actions-list">
            {actions.map((action) => {
              const done = completed.includes(action!.id);
              return (
                <li key={action!.id} className="action-item" data-done={done}>
                  <button
                    type="button"
                    className="check"
                    role="checkbox"
                    aria-checked={done}
                    aria-label={`Mark ${action!.title} as ${done ? 'not done' : 'done'}`}
                    onClick={() => onToggle(action!.id)}
                  >
                    {done ? <CheckIcon size={16} /> : null}
                  </button>
                  <div>
                    <p className="action-item__title">{action!.title}</p>
                    <p className="action-item__detail">
                      {action!.detail} About {action!.durationMin} min.
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {showNote ? (
          <p className="label card__note">
            Completing actions is optional. Reporting how you feel never costs you progress.
          </p>
        ) : null}
      </div>
    </Card>
  );
}
