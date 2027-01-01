// service function parameters validation

service ContactService {
  function hasContact(
    @mandatory
    @assert.format: '^\S+@\S+\.\S+$'
    email : String
  ) returns Boolean;
}
