export class Atom {
  public id = "";
  public name = "";
  public symbol = "";
  public atomicNumber = 0;
  public atomicMass = 0;
  public density = 0;
  public meltingPoint = 0;
  public boilingPoint = 0;
  public electronegativity = 0;
  public ionizationEnergy = 0;
  public electronAffinity = 0;
  public oxidationStates: number[] = [];
  public electrons: Uint8Array = new Uint8Array(0);

  get valenceElectrons(): number {
    if (this.electrons.length === 0) {
      return 0;
    }
    return this.electrons[this.electrons.length - 1];
  }
}
