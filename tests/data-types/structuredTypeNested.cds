// type with another type as an element

type GeoPoint {
  latitude  : Double;
  longitude : Double;
}

type Address {
  street   : String;
  location : GeoPoint;
}
