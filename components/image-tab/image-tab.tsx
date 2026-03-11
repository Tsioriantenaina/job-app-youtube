"use client";

import { useState } from "react";
import { Button } from "../ui/button";
import Image from "next/image";

enum Tabs {
  organize = "organize",
  hired = "hired",
  boards = "boards",
}

const ImageTab = () => {
  const [activeTab, setActiveTab] = useState(Tabs.organize);
  return (
    <section className="border-t bg-white py-16">
      <div className="container mx-auto px-4">
        <div className="mx-auto max-w-6xl">
          {/* Tabs */}
          <div className="flex gap-2 justify-center mb-8">
            <Button
              onClick={() => setActiveTab(Tabs.organize)}
              variant={activeTab === Tabs.organize ? "default" : "outline"}
              className={`cursor-pointer rounded-lg px-6 py-3 text-sm font-medium transition-colors duration-300 ${activeTab === Tabs.organize ? "bg-primary" : "bg-gray-100"}`}
            >
              Organize Application
            </Button>
            <Button
              onClick={() => setActiveTab(Tabs.hired)}
              variant={activeTab === Tabs.hired ? "default" : "outline"}
              className={`cursor-pointer rounded-lg px-6 py-3 text-sm font-medium transition-colors duration-300 ${activeTab === Tabs.hired ? "bg-primary" : "bg-gray-100"}`}
            >
              Get Hired
            </Button>
            <Button
              onClick={() => setActiveTab(Tabs.boards)}
              variant={activeTab === Tabs.boards ? "default" : "outline"}
              className={`cursor-pointer rounded-lg px-6 py-3 text-sm font-medium transition-colors duration-300 ${activeTab === Tabs.boards ? "bg-primary" : "bg-gray-100"}`}
            >
              Manage Boards
            </Button>
          </div>
          <div className="relative mx-auto max-w-5xl overflow-hidden rounded-lg border border-gray-200 shadow-xl">
            {activeTab === Tabs.organize && (
              <Image
                src="/hero-images/hero1.png"
                alt="Organize Application"
                width={1200}
                height={800}
              />
            )}
            {activeTab === Tabs.hired && (
              <Image
                src="/hero-images/hero2.png"
                alt="Get Hired"
                width={1200}
                height={800}
              />
            )}
            {activeTab === Tabs.boards && (
              <Image
                src="/hero-images/hero3.png"
                alt="Manage Boards"
                width={1200}
                height={800}
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default ImageTab;
