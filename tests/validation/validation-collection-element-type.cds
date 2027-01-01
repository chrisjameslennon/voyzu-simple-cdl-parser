// validation on array type

@assert.format: '^\S+@\S+\.\S+$'
type EmailAddress : String(255);

type EmailAddresses : many EmailAddress;

entity Contact {
  key id : Integer;
  emails : EmailAddresses;
}
