import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function Hit10() {
  return (
    <>
      <Header />
      <main className="w pg">
        <div className="hit">
          <div className="lead">
            <div className="meta">
              <b>Classement mensuel</b>
            </div>
            <h1 className="hd pt" style={{ margin: "12px 0 20px" }}>
              Hit 10
            </h1>
            <p>Les dix titres qui font vibrer la Guinée.</p>
          </div>
          <div>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
              <div className="row" key={n}>
                <span className="n">{n}</span>
                <div>
                  <div className="t">À venir</div>
                  <div className="s">Classement du mois</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
