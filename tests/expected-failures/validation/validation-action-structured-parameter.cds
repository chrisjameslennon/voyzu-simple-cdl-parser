// structured parameters applied to a service action

type Contact {
  @assert.format: '^[A-Z].*'
  name : String(100);

  @assert.range: [1, 10]
  priority : Integer;

  address : String not null;
}

service ContactService {
  action addContact(contact : Contact not null);
}
