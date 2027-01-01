// validation applied to service action parameters

service ContactService {
  action addContact(
    @mandatory name : String,
    @assert.range: [1, 10] priority : Integer
  );
}
