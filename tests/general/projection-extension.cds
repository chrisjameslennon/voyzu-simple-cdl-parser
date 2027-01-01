entity E { key id: Integer; name: String; } entity P as projection on E { id }; extend projection P with { name };
