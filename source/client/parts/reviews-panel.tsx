import type { JSX } from '@solidjs/web';
import { For, Show } from 'solid-js';
import type { LotPageView, ReviewRequest } from '#source/contract/api.ts';
import type { ReviewSubject } from '#source/domain/review.ts';
import { recordReview } from '#source/client/api/lots.ts';
import { copy, professionLabel, reviewSubjectLabel } from '#source/client/copy.ts';
import { enumValue } from '#source/client/enums.ts';
import { formatCalendarDate } from '#source/client/format.ts';
import {
  clearTypedFields,
  FormError,
  formText,
  formTexts,
  submittedForm,
} from '#source/client/forms.ts';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { createViewAction } from '#source/client/parts/view-action.ts';
import {
  allReviewSubjects,
  Profession,
  professionFor,
  ReviewProblem,
  reviewSubjects,
} from '#source/domain/review.ts';

export function ReviewsPanel(props: ReviewsPanelProps): JSX.Element {
  const action = createViewAction<LotPageView>((view) => props.onView(view));
  const submit = async (event: SubmitEvent): Promise<void> => {
    const formElement = event.currentTarget;
    const isSaved = await action.run(async () =>
      recordReview(props.view.opportunity.id, reviewFrom(submittedForm(event))),
    );
    if (isSaved && formElement instanceof HTMLFormElement) {
      clearTypedFields(formElement);
    }
  };
  return (
    <section aria-labelledby="reviews-title" class="panel">
      <h2 id="reviews-title">{copy.professionalReviews}</h2>
      <ReviewsSummary view={props.view} />
      <details>
        <summary>{copy.addReview}</summary>
        <form class="form" onSubmit={submit}>
          <label for="review-profession">{copy.profession}</label>
          <select id="review-profession" name="profession">
            <For each={Object.values(Profession)}>
              {(profession) => (
                <option selected={profession === Profession.LAWYER} value={profession}>
                  {professionLabel(profession)}
                </option>
              )}
            </For>
          </select>
          <label for="review-name">{copy.professionalName}</label>
          <input id="review-name" name="professionalName" required type="text" />
          <label for="review-registration">{copy.registrationNumber}</label>
          <input id="review-registration" name="registrationNumber" required type="text" />
          <label for="review-date">{copy.reviewedOn}</label>
          <input id="review-date" name="reviewedOn" required type="date" />
          <label for="review-scope">{copy.scope}</label>
          <textarea id="review-scope" name="scope" required />
          <fieldset class="choices">
            <legend>{copy.coveredAssumptions}</legend>
            <For each={reviewSubjects(props.view.opportunity.lot.saleType)}>
              {(subject) => (
                <label>
                  <input name="subjects" type="checkbox" value={subject} /> {subjectText(subject)}
                </label>
              )}
            </For>
          </fieldset>
          <ProblemList problems={action.problems()} />
          <button class="button" disabled={action.isSaving()} type="submit">
            {copy.recordReview}
          </button>
        </form>
      </details>
    </section>
  );
}

export function ReviewsSummary(props: ReviewsSummaryProps): JSX.Element {
  return (
    <>
      <h3>{copy.neededReviews}</h3>
      <ul class="stack">
        <For each={props.view.analysis.neededReviews}>
          {(subject) => (
            <li>
              {subjectText(subject)} ·{' '}
              {props.view.analysis.uncoveredReviews.includes(subject)
                ? copy.waitingForReview
                : copy.reviewed}
            </li>
          )}
        </For>
      </ul>
      <Show when={props.view.analysis.reviews.length === 0}>
        <p class="muted">{copy.emptyReviews}</p>
      </Show>
      <ol class="activity">
        <For each={props.view.analysis.reviews}>
          {(entry) => (
            <li>
              {formatCalendarDate(entry.review.reviewedOn)} ·{' '}
              {professionLabel(entry.review.profession)} · {entry.review.professionalName} (
              {entry.review.registrationNumber}) · {entry.review.scope} ·{' '}
              {entry.review.subjects.map((subject) => reviewSubjectLabel(subject)).join(', ')} ·{' '}
              {copy.author} {entry.authorName}
            </li>
          )}
        </For>
      </ol>
    </>
  );
}

function subjectText(subject: ReviewSubject): string {
  return `${reviewSubjectLabel(subject)} (${professionLabel(professionFor(subject))})`;
}

function reviewFrom(form: FormData): ReviewRequest {
  const profession = enumValue(Object.values(Profession), formText(form, 'profession'));
  if (profession == null) {
    throw new FormError(['profession']);
  }
  const subjects: ReviewSubject[] = [];
  for (const text of formTexts(form, 'subjects')) {
    const subject = enumValue(allReviewSubjects(), text);
    if (subject == null) {
      throw new FormError([ReviewProblem.SUBJECTS]);
    }
    subjects.push(subject);
  }
  return {
    profession,
    professionalName: formText(form, 'professionalName'),
    registrationNumber: formText(form, 'registrationNumber'),
    reviewedOn: formText(form, 'reviewedOn'),
    scope: formText(form, 'scope'),
    subjects,
  };
}

type ReviewsPanelProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};

type ReviewsSummaryProps = {
  view: LotPageView;
};
