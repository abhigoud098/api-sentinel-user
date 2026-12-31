import { useForm, type FieldValues, type SubmitHandler } from 'react-hook-form';
import type { FormDataFromConfig, IFieldConfig } from '@/interface';
import FormSelect from '@/components/Form/FormSelect';
import FormInput from '@/components/Form/FormInput';
import FormTextarea from '@/components/Form/FormTextarea';
import FormCheckbox from '@/components/Form/FormCheckbox';
import FormRadio from '@/components/Form/FormRadio';
import CustomButton, {
  type ICustomButtonProps,
} from '@/components/Base/CustomButton';
import FormDatepicker from '@/components/Form/FormDatePicker';
import FormMobile from './FormMobile';

interface IFormProps<T extends readonly IFieldConfig[]> {
  fields: T;
  onSubmit: SubmitHandler<FormDataFromConfig<T>>;
  width?: 'max-w-md';
  button?: {
    variant?: ICustomButtonProps['variant'];
    label?: string;
  };
}

export default function Form<const T extends readonly IFieldConfig[]>({
  fields,
  onSubmit,
  width = 'max-w-md',
  button = {
    variant: 'primary',
    label: 'Submit',
  },
}: IFormProps<T>) {
  const { control, handleSubmit, getFieldState, formState } = useForm<
    FieldValues,
    unknown,
    FormDataFromConfig<T>
  >();

  const renderField = (field: IFieldConfig) => {
    const { error } = getFieldState(field.name, formState);
    switch (field.type) {
      case 'select':
        return (
          <FormSelect
            key={field.name}
            field={field}
            control={control}
            error={error}
          />
        );
      case 'textarea':
        return (
          <FormTextarea
            key={field.name}
            field={field}
            control={control}
            error={error}
          />
        );
      case 'checkbox':
        return (
          <FormCheckbox
            key={field.name}
            field={field}
            control={control}
            error={error}
          />
        );
      case 'radio':
        return (
          <FormRadio
            key={field.name}
            field={field}
            control={control}
            error={error}
          />
        );
      case 'datepicker': {
        return (
          <FormDatepicker
            key={field.name}
            field={field}
            control={control}
            error={error}
          />
        );
      }
      case 'mobile':
        return (
          <FormMobile
            key={field.name}
            field={field}
            control={control}
            error={error}
          />
        );
      default:
        return (
          <FormInput
            key={field.name}
            field={field}
            control={control}
            error={error}
          />
        );
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className={`${width} mx-auto bg-white shadow-md rounded-xl p-6`}
    >
      {fields.map(renderField)}

      <CustomButton
        type="submit"
        variant={button['variant']}
        className="w-full"
      >
        {button['label']}
      </CustomButton>
    </form>
  );
}
