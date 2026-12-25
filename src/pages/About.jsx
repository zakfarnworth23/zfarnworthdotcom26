import React from "react";
import Layout from "../components/Layout.jsx";

// Always light under a dark navigation bar, whatever the device setting, so
// the portrait's white background blends into the page. The light half is the
// `theme-light` class in about.html.
export default function About() {
  return (
    <Layout page="about" darkNav>
      <main className="bg-apple-page pb-16">
        <section className="safe-x bg-[#fbfbfd] border-b border-apple-border mb-10 sm:mb-14">
          <div className="max-w-[980px] mx-auto px-6 pt-5">
            <div className="pb-2">
              <span className="text-xs sm:text-sm font-semibold text-apple-text">
                About
              </span>
            </div>

            <div className="border-t border-apple-border pt-8 sm:pt-10">
              <div className="grid grid-cols-1 md:grid-cols-12 md:gap-8 items-end">
                <div className="md:col-span-6 pb-8 sm:pb-12 md:pb-16">
                  <h1 className="text-4xl sm:text-5xl md:text-[48px] leading-[1.08333] font-semibold tracking-[-0.003em] text-apple-text mb-1 sm:mb-2 antialiased">
                    Zak Farnworth
                  </h1>

                  <p className="text-xl sm:text-2xl md:text-[24px] leading-[1.16667] font-normal tracking-[0.009em] text-apple-subtext antialiased">
                    Workplace Engineer
                  </p>
                </div>

                <div className="md:col-span-6 flex justify-center md:justify-end items-end">
                  <div className="w-full max-w-[260px] sm:max-w-[300px] md:max-w-[320px] h-[220px] sm:h-[280px] md:h-[300px] flex items-end justify-center overflow-hidden">
                    <img
                      src="https://downloads.farnworth.org.uk/images/zakfarnworth-official.PNG"
                      alt="Zak Farnworth Portrait"
                      className="block w-auto h-full max-h-[300px] object-contain object-bottom mix-blend-multiply"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="safe-x bg-apple-page">
          <div className="max-w-[980px] mx-auto px-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 sm:gap-14 text-apple-text text-sm sm:text-base leading-relaxed">
              <div className="space-y-5">
                <p>
                Zak Farnworth is Workplace Engineer at Capgemini, where
                he focuses on the support, design, implementation, and continuous
                improvement of services and functions within Microsoft 365 in
                medium to large environments on a global scale.
                </p>

                <p>
                  Prior to joining Capgemini, Zak held operational
                  technical roles, including at The Quill C of E Trust,
                  driving ICT Infrastructure, workflow
                  automation, and endpoint service delivery using AD, Entra, Intune, Power Automate, and Azure Automation.
                </p>
              </div>

              <div className="space-y-5">
                <p>
                  Zak specialises in building low-code solutions and process 
                  automations, leveraging Power Automate, Power Apps, and 
                  Azure Automation to streamline enterprise workflows.
                </p>

                <p>
                  He also maintains an active interest in hands-on system
                  engineering, managing home lab cluster architectures
                  powered by Proxmox, TrueNAS, and ZimaOS to stay updated 
                  and aware of emerging platforms and techniques in the 
                  Enterprise world.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
