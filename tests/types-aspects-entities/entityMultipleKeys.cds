// entity with multiple keys

entity Translation {
  key entityId : Integer;
  key language : String(5);
  text         : String;
}
