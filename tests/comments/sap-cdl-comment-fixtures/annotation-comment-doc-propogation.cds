// This demonstrates standard annotation propagation: a custom annotation such
// as @Foo.comment would propagate the same way. @Core.Description is recognised
// as documentation, but its propagation behaviour is not special.

@Core.Description: 'Name type documentation.'
type CommentName : String;

@Core.Description: 'Aspect documentation.'
aspect CommentAspect {
  @Core.Description: 'Name documentation.'
  name : CommentName;
}

entity CommentSource : CommentAspect {}
entity CommentInherited : CommentSource {}
