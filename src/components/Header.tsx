export default function Header() {
  return (
    <header className="header">
      <div className="header-left">
        <h1 className="logo">
          <span className="logo-icon">🔥</span>
          SHAMERS
        </h1>
        <p className="tagline">Social Habitation Accountability Movement Empowering Resident Solidarity</p>
      </div>
      <div className="header-right">
        <span style={{ fontSize: "0.78rem", color: "#a3a3a3" }}>Richmond, VA</span>
      </div>
    </header>
  );
}
