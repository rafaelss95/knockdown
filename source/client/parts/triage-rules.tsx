import type { ReactNode } from 'react';
import type { FormSubmit } from '#source/client/forms.ts';
import type { SettingsView } from '#source/contract/api.ts';
import type { SavedSearch } from '#source/domain/lot.ts';
import { loadSettings, saveRule, saveSearch } from '#source/client/api/groups.ts';
import {
  boardColumnLabel,
  boardRuleLabel,
  copy,
  decisionRuleLabel,
  decisionSubjectLabel,
  propertyKindLabel,
  saleTypeLabel,
} from '#source/client/copy.ts';
import { enumValue } from '#source/client/enums.ts';
import { basisPointsToField, centsToField } from '#source/client/format.ts';
import {
  formText,
  formTexts,
  optionalBasisPoints,
  optionalCents,
  submittedForm,
} from '#source/client/forms.ts';
import { useLoadedView } from '#source/client/loaded-view.ts';
import { Button, ButtonSize, ButtonTone } from '#source/client/parts/button.tsx';
import { Dialog } from '#source/client/parts/dialog.tsx';
import {
  CheckboxGroupField,
  SelectField,
  TextField,
  TextKind,
} from '#source/client/parts/fields.tsx';
import { FormDialog } from '#source/client/parts/form-dialog.tsx';
import { IconKind } from '#source/client/parts/icon.tsx';
import { Loaded } from '#source/client/parts/loaded.tsx';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/parts/skeleton.tsx';
import { useNotify } from '#source/client/parts/toast.tsx';
import { useViewAction } from '#source/client/parts/view-action.ts';
import { BoardColumn, boardColumns } from '#source/domain/board.ts';
import { DecisionRule } from '#source/domain/decision.ts';
import { SaleType } from '#source/domain/diligence.ts';
import { PropertyKind } from '#source/domain/lot.ts';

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
  return (
    <Dialog
      isCloseShown={false}
      title={copy.rulesAndAutomation}
      triggerIcon={IconKind.LIST_CHECKS}
      triggerLabel={copy.rulesAndAutomation}
      triggerSize={ButtonSize.SMALL}
      triggerTone={ButtonTone.SECONDARY}
    >
      {(close) => <RulesContent groupId={props.groupId} onClose={close} />}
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
          onClose={props.onClose}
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
      notify(copy.rulesSaved);
    }
  };
  return (
    <form className="dialog-form" onSubmit={submit}>
      <section className="dialog-section">
        <h3 className="section-label">{copy.columnRules}</h3>
        <ul className="rule-list">
          {boardColumns().map((column) =>
            column === BoardColumn.DISCOVERED ? (
              <li key={column}>
                <SearchDialog
                  groupId={props.groupId}
                  onView={props.onView}
                  search={props.view.details.group.savedSearch}
                />
              </li>
            ) : (
              <li className="rule-row" key={column}>
                <span className="rule-name">{boardColumnLabel(column)}</span>
                <span className="rule-text">{boardRuleLabel(column)}</span>
              </li>
            ),
          )}
        </ul>
      </section>
      <section className="dialog-section">
        <h3 className="section-label">{copy.groupVote}</h3>
        {props.view.details.rules.map((item) => (
          <SelectField
            defaultValue={item.rule}
            key={item.subject}
            label={decisionSubjectLabel(item.subject)}
            name={item.subject}
            options={ruleOptions}
          />
        ))}
      </section>
      <ProblemList problems={action.problems()} />
      <div className="dialog-actions">
        <Button onClick={props.onClose} tone={ButtonTone.SECONDARY}>
          {copy.cancel}
        </Button>
        <Button isBusy={action.isSaving()} isDisabled={action.isSaving()} isSubmit>
          {copy.save}
        </Button>
      </div>
    </form>
  );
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
      isSaving={action.isSaving()}
      onSubmit={submit}
      problems={action.problems()}
      submitLabel={copy.save}
      title={copy.editSavedSearch}
      triggerContent={
        <>
          <span className="row-trigger-title">
            {boardColumnLabel(BoardColumn.DISCOVERED)}
            <span className="row-trigger-note">{boardRuleLabel(BoardColumn.DISCOVERED)}</span>
          </span>
          <span className="row-trigger-value">{places.length === 0 ? '-' : places.join(', ')}</span>
        </>
      }
      triggerLabel={copy.editSavedSearch}
    >
      <div className="field-row">
        <TextField defaultValue={search.states.join(', ')} label={copy.states} name="states" />
        <TextField defaultValue={search.cities.join(', ')} label={copy.cities} name="cities" />
      </div>
      <CheckboxGroupField
        defaultValues={search.kinds}
        label={copy.kinds}
        name="kinds"
        options={kindOptions}
      />
      <CheckboxGroupField
        defaultValues={search.saleTypes}
        label={copy.saleTypes}
        name="saleTypes"
        options={saleTypeOptions}
      />
      <div className="field-row">
        <TextField
          defaultValue={centsToField(search.maximumPriceInCents)}
          kind={TextKind.DECIMAL}
          label={copy.maximumPrice}
          name="maximumPrice"
        />
        <TextField
          defaultValue={basisPointsToField(search.minimumDiscountInBasisPoints)}
          kind={TextKind.DECIMAL}
          label={copy.minimumDiscount}
          name="minimumDiscount"
        />
      </div>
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
  onClose: () => void;
};

type RulesSectionsProps = {
  groupId: string;
  onClose: () => void;
  onView: (view: SettingsView) => void;
  view: SettingsView;
};

type SearchDialogProps = {
  groupId: string;
  onView: (view: SettingsView) => void;
  search: SavedSearch;
};

type TriageRulesProps = {
  groupId: string;
};
