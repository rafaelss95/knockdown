import type { ReactNode } from 'react';
import { useState } from 'react';
import type { FormSubmit } from '#source/client/forms';
import type { SettingsView } from '#source/contract/api';
import type { SavedSearch } from '#source/domain/lot';
import { loadSettings, saveRule, saveSearch } from '#source/client/api/groups';
import {
  pipelineColumnLabel,
  pipelineRuleLabel,
  copy,
  decisionRuleLabel,
  decisionSubjectLabel,
  propertyKindLabel,
  saleTypeLabel,
} from '#source/client/copy';
import { Accordion } from '#source/client/design-system/accordion';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button';
import { CheckboxGroupField } from '#source/client/design-system/checkbox-group-field';
import { Dialog, DialogForm } from '#source/client/design-system/dialog';
import { DiscardDialog, FormDialog } from '#source/client/design-system/form-dialog';
import { FieldRow, FormSection } from '#source/client/design-system/form-section';
import { ListChecksIcon } from '#source/client/design-system/icon';
import { MoneyField } from '#source/client/design-system/money-field';
import { PercentField } from '#source/client/design-system/percent-field';
import { ProblemList } from '#source/client/design-system/problem-list';
import { SelectField } from '#source/client/design-system/select-field';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/design-system/skeleton';
import { TextField } from '#source/client/design-system/text-field';
import { useNotify } from '#source/client/design-system/toast';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography';
import { enumValue } from '#source/client/enums';
import { Loaded } from '#source/client/features/common/loaded';
import { useViewAction } from '#source/client/features/common/view-action';
import { basisPointsToField, centsToField } from '#source/client/format';
import {
  formText,
  formTexts,
  optionalBasisPoints,
  optionalCents,
  submittedForm,
} from '#source/client/forms';
import { useLoadedView } from '#source/client/loaded-view';
import { DecisionRule } from '#source/domain/decision';
import { SaleType } from '#source/domain/diligence';
import { PropertyKind } from '#source/domain/lot';
import { PipelineColumn, pipelineColumns } from '#source/domain/pipeline';

const ruleOptions = Object.values(DecisionRule).map((rule) => ({
  label: decisionRuleLabel(rule),
  value: rule,
}));
const kindOptions = Object.values(PropertyKind).map((kind) => ({
  label: propertyKindLabel(kind),
  value: kind,
}));
const saleTypeOptions = Object.values(SaleType).map((saleType) => ({
  label: saleTypeLabel(saleType),
  value: saleType,
}));

export function TriageRules(props: TriageRulesProps): ReactNode {
  const [isEdited, setIsEdited] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  return (
    <Dialog
      isCloseBlocked={isEdited}
      isCloseShown={false}
      onBlockedClose={() => setIsAsking(true)}
      onClose={() => setIsEdited(false)}
      route="triage-rules"
      title={copy.pipeline.rulesAndAutomation}
      triggerIcon={ListChecksIcon}
      triggerLabel={copy.pipeline.rulesAndAutomation}
      triggerSize={ButtonSize.SMALL}
      triggerTone={ButtonTone.SECONDARY}
    >
      {(close) => (
        <>
          <RulesContent
            groupId={props.groupId}
            onCancel={() => (isEdited ? setIsAsking(true) : close())}
            onClose={close}
            onEdit={() => setIsEdited(true)}
          />
          <DiscardDialog
            isOpen={isAsking}
            onDiscard={() => {
              setIsAsking(false);
              close();
            }}
            onKeep={() => setIsAsking(false)}
          />
        </>
      )}
    </Dialog>
  );
}

function RulesContent(props: RulesContentProps): ReactNode {
  const loaded = useLoadedView(async () => loadSettings(props.groupId), props.groupId);
  const handleView = loaded.show;
  return (
    <Loaded
      fallback={<ScreenSkeleton columnCount={1} rowCount={4} variant={SkeletonVariant.FORM} />}
      loaded={loaded}
    >
      {(view) => (
        <RulesSections
          groupId={props.groupId}
          onCancel={props.onCancel}
          onClose={props.onClose}
          onEdit={props.onEdit}
          onView={handleView}
          view={view}
        />
      )}
    </Loaded>
  );
}

function RulesSections(props: RulesSectionsProps): ReactNode {
  const action = useViewAction<SettingsView>((view) => props.onView(view));
  const notify = useNotify();
  const submit = async (event: FormSubmit): Promise<void> => {
    event.preventDefault();
    const form = submittedForm(event);
    const changed = props.view.details.rules.flatMap((item) => {
      const rule = enumValue(Object.values(DecisionRule), formText(form, item.subject));
      return rule == null || rule === item.rule ? [] : [{ rule, subject: item.subject }];
    });
    const isSaved = await action.run(async () => {
      let view: SettingsView | null = null;
      for (const request of changed) {
        view = await saveRule(props.groupId, request);
      }
      return view ?? props.view;
    });
    if (isSaved) {
      props.onClose();
      notify(copy.pipeline.rulesSaved);
    }
  };
  return (
    <DialogForm
      actions={
        <>
          <Button onClick={props.onCancel} tone={ButtonTone.SECONDARY}>
            {copy.action.cancel}
          </Button>
          <Button isBusy={action.isSaving()} isSubmit>
            {copy.action.save}
          </Button>
        </>
      }
      onEdit={props.onEdit}
      onSubmit={(event) => void submit(event)}
    >
      <FormSection title={copy.pipeline.columnRules}>
        <Accordion
          entries={pipelineColumns.map((column) => ({
            content: (
              <ColumnRule
                column={column}
                groupId={props.groupId}
                onView={props.onView}
                search={props.view.details.group.savedSearch}
              />
            ),
            label: pipelineColumnLabel(column),
            value: column,
          }))}
        />
      </FormSection>
      <FormSection title={copy.decision.groupVote}>
        {props.view.details.rules.map((item) => (
          <SelectField
            defaultValue={item.rule}
            key={item.subject}
            label={decisionSubjectLabel(item.subject)}
            name={item.subject}
            options={ruleOptions}
          />
        ))}
      </FormSection>
      <ProblemList problems={action.problems()} />
    </DialogForm>
  );
}

function ColumnRule(props: ColumnRuleProps): ReactNode {
  switch (props.column) {
    case PipelineColumn.BID_PLACED:
    case PipelineColumn.DILIGENCE:
    case PipelineColumn.DISCARDED:
    case PipelineColumn.IN_ANALYSIS:
    case PipelineColumn.READY_TO_BID:
    case PipelineColumn.WON:
      return (
        <Paragraph size={TextSize.CAPTION} tone={TextTone.SOFT}>
          {pipelineRuleLabel(props.column)}
        </Paragraph>
      );
    case PipelineColumn.DISCOVERED:
      return <SearchDialog groupId={props.groupId} onView={props.onView} search={props.search} />;
  }
}

function SearchDialog(props: SearchDialogProps): ReactNode {
  const action = useViewAction<SettingsView>((view) => props.onView(view));
  const { search } = props;
  const places = [...search.states, ...search.cities];
  const submit = async (form: FormData): Promise<boolean> =>
    action.run(async () =>
      saveSearch(props.groupId, {
        cities: listOf(formText(form, 'cities')),
        kinds: membersOf(Object.values(PropertyKind), formTexts(form, 'kinds')),
        maximumPriceInCents: optionalCents(form, 'maximumPrice'),
        minimumDiscountInBasisPoints: optionalBasisPoints(form, 'minimumDiscount'),
        saleTypes: membersOf(Object.values(SaleType), formTexts(form, 'saleTypes')),
        states: listOf(formText(form, 'states')).map((state) => state.toUpperCase()),
      }),
    );
  return (
    <FormDialog
      doneText={copy.search.updated}
      isSaving={action.isSaving()}
      onSubmit={submit}
      problems={action.problems()}
      route="saved-search"
      submitLabel={copy.action.save}
      title={copy.search.edit}
      triggerLabel={copy.search.edit}
      triggerRow={{
        note: pipelineRuleLabel(PipelineColumn.DISCOVERED),
        title: copy.search.label,
        value: places.length === 0 ? '-' : places.join(', '),
      }}
    >
      <FieldRow>
        <TextField
          defaultValue={search.states.join(', ')}
          label={copy.address.states}
          name="states"
        />
        <TextField
          defaultValue={search.cities.join(', ')}
          label={copy.address.cities}
          name="cities"
        />
      </FieldRow>
      <CheckboxGroupField
        defaultValues={search.kinds}
        label={copy.property.kinds}
        name="kinds"
        options={kindOptions}
      />
      <CheckboxGroupField
        defaultValues={search.saleTypes}
        label={copy.saleTerms.types}
        name="saleTypes"
        options={saleTypeOptions}
      />
      <FieldRow>
        <MoneyField
          defaultValue={centsToField(search.maximumPriceInCents)}
          label={copy.filter.maximumPriceShort}
          name="maximumPrice"
        />
        <PercentField
          defaultValue={basisPointsToField(search.minimumDiscountInBasisPoints)}
          label={copy.filter.minimumDiscount}
          name="minimumDiscount"
        />
      </FieldRow>
    </FormDialog>
  );
}

function listOf(text: string): string[] {
  return text
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function membersOf<T extends string>(members: readonly T[], texts: readonly string[]): T[] {
  const found: T[] = [];
  for (const text of texts) {
    const member = enumValue(members, text);
    if (member != null) {
      found.push(member);
    }
  }
  return found;
}

type RulesContentProps = {
  groupId: string;
  onCancel: () => void;
  onClose: () => void;
  onEdit: () => void;
};

type RulesSectionsProps = {
  groupId: string;
  onCancel: () => void;
  onClose: () => void;
  onEdit: () => void;
  onView: (view: SettingsView) => void;
  view: SettingsView;
};

type ColumnRuleProps = {
  column: PipelineColumn;
  groupId: string;
  onView: (view: SettingsView) => void;
  search: SavedSearch;
};

type SearchDialogProps = {
  groupId: string;
  onView: (view: SettingsView) => void;
  search: SavedSearch;
};

type TriageRulesProps = {
  groupId: string;
};
