import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import ActionMenu from './ActionMenu';
import CustomSelect from './CustomSelect';

afterEach(cleanup);
it('closes an open select on outside tap without blurring closed selects', () => {
  const onBlur = vi.fn();
  const onChange = vi.fn();
  render(
    <CustomSelect
      value=""
      placeholder="Choose"
      options={[{ value: 'a', label: 'Example' }]}
      onBlur={onBlur}
      onChange={onChange}
    />
  );
  fireEvent.click(screen.getByText('Choose'));
  fireEvent.pointerDown(document.body, { pointerType: 'touch' });
  fireEvent.click(document.body);
  expect(screen.queryByText('Example')).toBeNull();
  expect(onBlur).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByText('Choose'));
  fireEvent.click(screen.getByText('Example'));
  expect(onChange).toHaveBeenCalledWith('a');
});
it('dismisses menus on outside click, Escape and action selection', () => {
  const action = vi.fn();
  render(
    <>
      <ActionMenu label="Actions">
        <button onClick={action}>Analyze</button>
      </ActionMenu>
      <div>Outside</div>
    </>
  );
  const toggle = screen.getByLabelText('Actions');
  fireEvent.click(toggle);
  expect(toggle.closest('details')).toHaveAttribute('open');
  fireEvent.click(screen.getByText('Outside'));
  expect(toggle.closest('details')).not.toHaveAttribute('open');
  fireEvent.click(toggle);
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(toggle.closest('details')).not.toHaveAttribute('open');
  fireEvent.click(toggle);
  fireEvent.click(screen.getByText('Analyze'));
  expect(action).toHaveBeenCalledTimes(1);
  expect(toggle.closest('details')).not.toHaveAttribute('open');
});
