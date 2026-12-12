import type { ReactNode } from 'react';
import { useId, useState } from 'react';
import { FileUpIcon } from '#source/client/design-system/icon';
import '#source/client/design-system/field.css';
import '#source/client/design-system/file-field.css';

export function FileField(props: FileFieldProps): ReactNode {
  const id = useId();
  const [fileName, setFileName] = useState<string | null>(null);
  return (
    <div className="field">
      <label className="file-drop" htmlFor={id}>
        <FileUpIcon />
        <span className="file-drop-title">{fileName ?? props.label}</span>
        {props.hint == null ? null : <span className="field-hint">{props.hint}</span>}
      </label>
      <input
        accept={props.accept}
        className="file-input"
        id={id}
        name={props.name}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0] ?? null;
          setFileName(file?.name ?? null);
          props.onChange?.(file);
        }}
        required={props.isRequired}
        type="file"
      />
    </div>
  );
}

type FileFieldProps = {
  readonly accept?: string | undefined;
  readonly hint?: string | undefined;
  readonly isRequired?: boolean | undefined;
  readonly label: string;
  readonly name: string;
  readonly onChange?: ((file: File | null) => void) | undefined;
};
