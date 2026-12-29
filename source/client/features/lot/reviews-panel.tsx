import type { ReactNode } from 'react';
import type { LotPageView, ReviewRequest } from '#source/contract/api';
import type { ReviewOption, ReviewSubject } from '#source/domain/review';
import { recordReview } from '#source/client/api/lots';
import { copy } from '#source/client/copy';
import { Badge } from '#source/client/design-system/badge';
import { CheckboxGroupField } from '#source/client/design-system/checkbox-group-field';
import { DateField } from '#source/client/design-system/date-field';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { FieldRow } from '#source/client/design-system/form-section';
import { Space, Stack } from '#source/client/design-system/layout';
import { DefinitionList, DefinitionLook, List } from '#source/client/design-system/list';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { SelectField } from '#source/client/design-system/select-field';
import { TextAreaField } from '#source/client/design-system/text-area-field';
import { TextField } from '#source/client/design-system/text-field';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import { Paragraph, Subheading, Text, TextSize } from '#source/client/design-system/typography';
import { enumValue } from '#source/client/enums';
import { optionsOf } from '#source/client/features/common/select-options';
import { useViewAction } from '#source/client/features/common/view-action';
import { formatCalendarDate } from '#source/client/format';
import { FormError, formText, formTexts } from '#source/client/forms';
import { contentKey } from '#source/client/keys';
import { professionLabel, reviewSubjectLabel } from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { DialogName } from '#source/contract/app-addresses';
import { textLimits, TextKind } from '#source/domain/field-limits';
import { Profession, ReviewProblem } from '#source/domain/review';

const professionOptions = optionsOf(Object.values(Profession), professionLabel);

export function ReviewsPanel(props: ReviewsPanelProps): ReactNode {
  const action = useViewAction<LotPageView>(props.onView);
  return (
    <Panel look={PanelLook.PLAIN} title={screenCopy.review.title}>
      <ReviewsSummary view={props.view} />
      <FormDialog
        doneText={screenCopy.review.added}
        isSaving={action.isSaving()}
        onSubmit={(form) =>
          action.run(() =>
            recordReview(
              props.view.opportunity.id,
              reviewFrom(form, props.view.analysis.reviewOptions),
            ),
          )
        }
        problems={action.problems()}
        route={DialogName.NEW_REVIEW}
        title={screenCopy.review.add}
        triggerLabel={screenCopy.review.add}
      >
        <ReviewFields options={props.view.analysis.reviewOptions} />
      </FormDialog>
    </Panel>
  );
}

export function ReviewsSummary(props: ReviewsSummaryProps): ReactNode {
  return (
    <>
      <Subheading>{screenCopy.review.needed}</Subheading>
      <DefinitionList.Root look={DefinitionLook.ROWS}>
        {props.view.analysis.neededReviews.map((subject) => (
          <DefinitionList.Item
            key={subject}
            term={
              <Stack gap={Space.XXSMALL}>
                <Text size={TextSize.SMALL}>{reviewSubjectLabel(subject)}</Text>
                <Text size={TextSize.TINY} tone={Emphasis.SOFT}>
                  {professionText(subject, props.view.analysis.reviewOptions)}
                </Text>
              </Stack>
            }
          >
            {props.view.analysis.uncoveredReviews.includes(subject) ? (
              <Badge tone={Tone.WARNING}>{screenCopy.review.waiting}</Badge>
            ) : (
              <Badge tone={Tone.SUCCESS}>{screenCopy.review.reviewed}</Badge>
            )}
          </DefinitionList.Item>
        ))}
      </DefinitionList.Root>
      {props.view.analysis.reviews.length === 0 ? (
        <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
          {screenCopy.review.empty}
        </Paragraph>
      ) : null}
      <List.Root gap={Space.SMALL}>
        {props.view.analysis.reviews.map((entry) => (
          <List.Item key={contentKey(entry)}>
            {formatCalendarDate(entry.review.reviewedOn)} ·{' '}
            {professionLabel(entry.review.profession)} · {entry.review.professionalName} (
            {entry.review.registrationNumber}) · {entry.review.scope} ·{' '}
            {entry.review.subjects.map((subject) => reviewSubjectLabel(subject)).join(', ')} ·{' '}
            {copy.common.author} {entry.authorName}
          </List.Item>
        ))}
      </List.Root>
    </>
  );
}

function professionText(subject: ReviewSubject, options: ReadonlyArray<ReviewOption>): string {
  const option = options.find((entry) => entry.subject === subject);
  return option == null ? '' : professionLabel(option.profession);
}

function reviewFrom(form: FormData, options: ReadonlyArray<ReviewOption>): ReviewRequest {
  const profession = enumValue(Object.values(Profession), formText(form, 'profession'));
  if (profession == null) {
    throw new FormError(['profession']);
  }
  const subjects: ReviewSubject[] = [];
  for (const text of formTexts(form, 'subjects')) {
    const subject = enumValue(
      options.map((option) => option.subject),
      text,
    );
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

function ReviewFields({ options }: ReviewFieldsProps): ReactNode {
  return (
    <>
      <SelectField
        defaultValue={Profession.LAWYER}
        label={screenCopy.review.profession}
        name="profession"
        options={professionOptions}
      />
      <FieldRow>
        <TextField
          isRequired
          label={screenCopy.review.professionalName}
          maximumLength={textLimits[TextKind.NAME].maximumLength}
          name="professionalName"
        />
        <TextField
          isRequired
          label={screenCopy.reading.registrationNumber}
          maximumLength={textLimits[TextKind.CODE].maximumLength}
          name="registrationNumber"
        />
      </FieldRow>
      <DateField isRequired label={screenCopy.review.reviewedOn} name="reviewedOn" />
      <TextAreaField
        isRequired
        label={screenCopy.review.scope}
        maximumLength={textLimits[TextKind.DESCRIPTION].maximumLength}
        name="scope"
      />
      <CheckboxGroupField
        label={screenCopy.assumption.covered}
        name="subjects"
        options={options.map((option) => ({
          label: `${reviewSubjectLabel(option.subject)} (${professionLabel(option.profession)})`,
          value: option.subject,
        }))}
      />
    </>
  );
}

type ReviewFieldsProps = { options: ReadonlyArray<ReviewOption> };

type ReviewsPanelProps = { onView: (view: LotPageView) => void; view: LotPageView };

type ReviewsSummaryProps = { view: LotPageView };
