// case expression
// column references, comparisons, multiple when branches and else

entity Products {
  price : Double;

  priceBand : String =
    case
      when price > 100 then 'HIGH'
      when price > 50 then 'MEDIUM'
      else 'LOW'
    end stored;
}
