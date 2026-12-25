export function WalletHubHero() {
  return (
    <section className="explore-hero grid gap-3 sm:gap-5 lg:flex-col lg:justify-center lg:items-center">
      <div>
        <h1 className="mt-1 max-w-2xl text-[2rem] text-center font-extrabold leading-[1.16] tracking-[-0.05em] text-white sm:mt-2 sm:text-5xl sm:font-semibold sm:leading-[1.04] xl:text-[3.6rem]">
          <span className="max-[639px]:block">Sua porta de entrada</span>{" "}
          <span className="max-[639px]:block">
            para{" "}
            <span className="hero-title-gradient bg-gradient-to-r from-[#a84dff] via-[#7b6bff] to-[#14f1bd] bg-clip-text text-transparent">
              Solana
            </span>
          </span>
        </h1>
        <p className="mt-1 max-w-xl text-[13px] lg:mx-auto leading-5 text-muted max-[639px]:text-[#94a3b8] sm:mt-2 sm:text-base sm:leading-7">
          <span className="min-[640px]:hidden">
            Acompanhe seu saldo, interaja com o ecossistema e transacione com
            rapidez tátil.
          </span>
          <span className="hidden text-center min-[640px]:inline">
            Acompanhe seu saldo, gerencie sua carteira e envie SOL em um só
            lugar.
          </span>
        </p>
      </div>
    </section>
  );
}
