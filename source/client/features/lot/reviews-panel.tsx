import type { ReactNode } from 'react';
import type { LotPageView, ReviewRequest } from '#source/contract/api.ts';
import type { ReviewSubject } from '#source/domain/review.ts';
import { recordReview } from '#source/client/api/lots.ts';
import { copy, professionLabel, reviewSubjectLabel } from '#source/client/copy.ts';
import { Badge, BadgeTone } from '#source/client/design-system/badge.tsx';
import { CheckboxGroupField } from '#source/client/design-system/fields/checkbox-group-field.tsx';
import { DateField } from '#source/client/design-system/fields/date-field.tsx';
import { SelectField } from '#source/client/design-system/fields/select-field.tsx';
import { TextAreaField } from '#source/client/design-system/fields/text-area-field.tsx';
import { TextField } from '#source/client/design-system/fields/text-field.tsx';
import { FormDialog } from '#source/client/design-system/form-dialog.tsx';
import { enumValue } from '#source/client/enums.ts';
import { useViewAction } from '#source/client/features/common/view-action.ts';
import { formatCalendarDate } from '#source/client/format.ts';
import { FormError, formText, formTexts } from '#source/client/forms.ts';
import { contentKey } from '#source/client/keys.ts';
import {
  allReviewSubjects,
  Profession,
  professionFor,
  ReviewProblem,
  reviewSubjects,
} from '#source/domain/review.ts';

const professionOptions = Object.values(Profession).map((profession) => ({
  label: professionLabel(profession),
  value: profession,
}));

export function ReviewsPanel(props: ReviewsPanelProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  return (
    <section aria-labelledby="reviews-title" className="panel">
      <h2 id="reviews-title">{copy.professionalReviews}</h2>
      <ReviewsSummary view={props.view} />
      <FormDialog
        isSaving={action.isSaving()}
        onSubmit={async (form) =>
          action.run(async () => recordReview(props.view.opportunity.id, reviewFrom(form)))
        }
        problems={action.problems()}
        submitLabel={copy.save}
        title={copy.addReview}
        triggerLabel={copy.addReview}
      >
        <SelectField
          defaultValue={Profession.LAWYER}
          label={copy.profession}
          name="profession"
          options={professionOptions}
        />
        <div className="field-row">
          <TextField isRequired label={copy.professionalName} name="professionalName" />
          <TextField isRequired label={copy.registrationNumber} name="registrationNumber" />
        </div>
        <DateField isRequired label={copy.reviewedOn} name="reviewedOn" />
        <TextAreaField isRequired label={copy.scope} name="scope" />
        <CheckboxGroupField
          label={copy.coveredAssumptions}
          name="subjects"
          options={reviewSubjects(props.view.opportunity.lot.saleType).map((subject) => ({
            label: subjectText(subject),
            value: subject,
          }))}
        />
      </FormDialog>
    </section>
  );
}

export function ReviewsSummary(props: ReviewsSummaryProps): ReactNode {
  return (
    <>
      <h3 className="section-title">{copy.neededReviews}</h3>
      <ul className="review-list">
        {props.view.analysis.neededReviews.map((subject) => (
          <li className="review-row" key={subject}>
            <span className="review-name">
              {reviewSubjectLabel(subject)}
              <span className="panel-note">{professionLabel(professionFor(subject))}</span>
            </span>
            {props.view.analysis.uncoveredReviews.includes(subject) ? (
              <Badge tone={BadgeTone.WARNING}>{copy.waitingForReview}</Badge>
            ) : (
              <Badge tone={BadgeTone.SUCCESS}>{copy.reviewed}</Badge>
            )}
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
