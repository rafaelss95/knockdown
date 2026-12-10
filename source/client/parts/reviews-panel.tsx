import type { ReactNode } from 'react';
import type { FormSubmit } from '#source/client/forms.ts';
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
import { contentKey } from '#source/client/keys.ts';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { useViewAction } from '#source/client/parts/view-action.ts';
import {
  allReviewSubjects,
  Profession,
  professionFor,
  ReviewProblem,
  reviewSubjects,
} from '#source/domain/review.ts';

export function ReviewsPanel(props: ReviewsPanelProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const submit = async (event: FormSubmit): Promise<void> => {
    const formElement = event.currentTarget;
    const isSaved = await action.run(async () =>
      recordReview(props.view.opportunity.id, reviewFrom(submittedForm(event))),
    );
    if (isSaved && formElement instanceof HTMLFormElement) {
      clearTypedFields(formElement);
    }
  };
  return (
    <section aria-labelledby="reviews-title" className="panel">
      <h2 id="reviews-title">{copy.professionalReviews}</h2>
      <ReviewsSummary view={props.view} />
      <details>
        <summary>{copy.addReview}</summary>
        <form className="form" onSubmit={submit}>
          <label htmlFor="review-profession">{copy.profession}</label>
          <select id="review-profession" name="profession">
            {Object.values(Profession).map((profession) => (
              <option
                key={profession}
                selected={profession === Profession.LAWYER}
                value={profession}
              >
                {professionLabel(profession)}
              </option>
            ))}
          </select>
          <label htmlFor="review-name">{copy.professionalName}</label>
          <input id="review-name" name="professionalName" required type="text" />
          <label htmlFor="review-registration">{copy.registrationNumber}</label>
          <input id="review-registration" name="registrationNumber" required type="text" />
          <label htmlFor="review-date">{copy.reviewedOn}</label>
          <input id="review-date" name="reviewedOn" required type="date" />
          <label htmlFor="review-scope">{copy.scope}</label>
          <textarea id="review-scope" name="scope" required />
          <fieldset className="choices">
            <legend>{copy.coveredAssumptions}</legend>
            {reviewSubjects(props.view.opportunity.lot.saleType).map((subject) => (
              <label key={subject}>
                <input name="subjects" type="checkbox" value={subject} /> {subjectText(subject)}
              </label>
            ))}
          </fieldset>
          <ProblemList problems={action.problems()} />
          <button className="button" disabled={action.isSaving()} type="submit">
            {copy.recordReview}
          </button>
        </form>
      </details>
    </section>
  );
}

export function ReviewsSummary(props: ReviewsSummaryProps): ReactNode {
  return (
    <>
      <h3>{copy.neededReviews}</h3>
      <ul className="stack">
        {props.view.analysis.neededReviews.map((subject) => (
          <li key={subject}>
            {subjectText(subject)} ·{' '}
            {props.view.analysis.uncoveredReviews.includes(subject)
              ? copy.waitingForReview
              : copy.reviewed}
          </li>
        ))}
      </ul>
      {props.view.analysis.reviews.length === 0 ? (
        <p className="muted">{copy.emptyReviews}</p>
      ) : null}
      <ol className="activity">
        {props.view.analysis.reviews.map((entry) => (
          <li key={contentKey(entry)}>
            {formatCalendarDate(entry.review.reviewedOn)} ·{' '}
            {professionLabel(entry.review.profession)} · {entry.review.professionalName} (
            {entry.review.registrationNumber}) · {entry.review.scope} ·{' '}
            {entry.review.subjects.map((subject) => reviewSubjectLabel(subject)).join(', ')} ·{' '}
            {copy.author} {entry.authorName}
          </li>
        ))}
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
