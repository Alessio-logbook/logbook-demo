-- Salva in modo atomico una spesa e le sue quote: crea la spesa se p_expense_id è nullo,
-- altrimenti la aggiorna sostituendone le quote.
-- p_shares: [{"person_id": "<uuid>", "amount_cents": 1234}, ...]
--
-- "security invoker": valgono le policy RLS di chi chiama. L'appartenenza di pagatore e
-- quote allo stesso viaggio è garantita dalle chiavi esterne composte.
create function public.save_expense(
  p_trip_id uuid,
  p_title text,
  p_amount_cents bigint,
  p_date date,
  p_paid_by uuid,
  p_shares jsonb,
  p_expense_id uuid default null
) returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if (
    select sum(s.amount_cents)
    from jsonb_to_recordset(p_shares) as s (amount_cents bigint)
  ) is distinct from p_amount_cents then
    raise exception 'La somma delle quote deve coincidere con l''importo della spesa'
      using errcode = 'check_violation';
  end if;

  if p_expense_id is null then
    insert into public.expenses (trip_id, title, amount_cents, date, paid_by)
    values (p_trip_id, p_title, p_amount_cents, p_date, p_paid_by)
    returning id into v_id;
  else
    update public.expenses
    set title = p_title, amount_cents = p_amount_cents, date = p_date, paid_by = p_paid_by
    where id = p_expense_id and trip_id = p_trip_id
    returning id into v_id;

    if v_id is null then
      raise exception 'Spesa non trovata' using errcode = 'no_data_found';
    end if;

    delete from public.expense_shares where expense_id = v_id;
  end if;

  insert into public.expense_shares (trip_id, expense_id, person_id, amount_cents)
  select p_trip_id, v_id, s.person_id, s.amount_cents
  from jsonb_to_recordset(p_shares) as s (person_id uuid, amount_cents bigint);

  return v_id;
end;
$$;

revoke execute on function public.save_expense from public, anon;
grant execute on function public.save_expense to authenticated;
