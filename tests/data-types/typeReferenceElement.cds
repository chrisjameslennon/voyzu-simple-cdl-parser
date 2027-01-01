// pass through entity element

entity Author {
  firstName : String(100);
}

entity Book {
  authorName : Author:firstName;
}
