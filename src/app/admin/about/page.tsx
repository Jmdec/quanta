// app/admin/about/page.tsx
"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import { ResourceSection } from "@/components/admin/about/resource-section";
import { SettingsSection } from "@/components/admin/about/settings-section";
import {
  centerFields,
  contactFields,
  heroImageFields,
  heroTextFields,
  mainEmailFields,
  milestoneFields,
  missionFields,
  phoneFields,
  placeFields,
  specFields,
  valueFields,
} from "@/components/admin/about/config";

// The active tab lives in the URL hash (#values) so refresh and
// the back button keep you where you were.
const subscribe = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};
const getHash = () => window.location.hash.slice(1);
const getServerHash = () => "";

const TABS: { id: string; label: string; hint: string; content: ReactNode }[] =
  [
    {
      id: "hero",
      label: "Hero",
      hint: "the green banner at the very top, with the headline, intro and photo.",
      content: (
        <>
          <SettingsSection
            title="Hero text"
            description="The headline and intro in the banner."
            fields={heroTextFields}
          />
          <SettingsSection
            title="Hero image"
            description="The photo in the card on the right of the banner."
            fields={heroImageFields}
          />
        </>
      ),
    },
    {
      id: "history",
      label: "Our history",
      hint: "the timeline cards and the green number tiles.",
      content: (
        <>
          <ResourceSection
            resource="milestones"
            title="Timeline"
            singular="milestone"
            description="The three-step story shown in the history section."
            fields={milestoneFields}
            titleKey="title"
            display={[
              { key: "tag", header: "Label" },
              { key: "title", header: "Title", strong: true },
              { key: "copy", header: "Description" },
            ]}
          />
          <ResourceSection
            resource="specs"
            title="Company facts"
            singular="fact"
            description="The green number tiles under the timeline."
            fields={specFields}
            titleKey="label"
            display={[
              { key: "value", header: "Value", strong: true },
              { key: "label", header: "Label" },
            ]}
          />
        </>
      ),
    },
    {
      id: "mission",
      label: "Mission & vision",
      hint: "the green band with the vision and mission cards.",
      content: (
        <SettingsSection
          title="Mission & vision"
          description="The two statements shown on the green banner."
          fields={missionFields}
        />
      ),
    },
    {
      id: "values",
      label: "Core values",
      hint: "the ring diagram with seven numbered pins.",
      content: (
        <ResourceSection
          resource="values"
          title="Core values"
          singular="value"
          description="Pinned around the rings. Order sets the pin number."
          fields={valueFields}
          titleKey="name"
          maxItems={7}
          display={[
            { key: "name", header: "Value", strong: true },
            { key: "caption", header: "Caption" },
            { key: "description", header: "Hover description" },
          ]}
        />
      ),
    },
    {
      id: "locations",
      label: "Where to find us",
      hint: "the Where to find us section: location cards and the green contact card.",
      content: (
        <>
          <ResourceSection
            resource="places"
            title="Main locations"
            singular="location"
            fields={placeFields}
            titleKey="title"
            display={[
              { key: "tag", header: "Type" },
              { key: "title", header: "Place", strong: true },
              { key: "address", header: "Address" },
            ]}
          />
          <ResourceSection
            resource="phones"
            title="Phone numbers"
            singular="number"
            description="Landline, mobile and fax numbers for customer service."
            fields={phoneFields}
            titleKey="number"
            display={[
              { key: "type", header: "Group" },
              { key: "label", header: "Label" },
              { key: "number", header: "Number", strong: true },
            ]}
          />
          <ResourceSection
            resource="contacts"
            title="Department emails"
            singular="contact"
            fields={contactFields}
            titleKey="label"
            display={[
              { key: "label", header: "Department", strong: true },
              { key: "email", header: "Email" },
            ]}
          />
          <SettingsSection
            title="Main email"
            description="Shown under the phone numbers."
            fields={mainEmailFields}
          />
        </>
      ),
    },
    {
      id: "distribution",
      label: "Distribution centers",
      hint: "the Philippines map and the list of centers.",
      content: (
        <ResourceSection
          resource="centers"
          title="Distribution centers"
          singular="center"
          description="Pin numbers on the map follow the display order."
          fields={centerFields}
          titleKey="name"
          display={[
            { key: "group", header: "Group" },
            { key: "name", header: "Name", strong: true },
            { key: "address", header: "Address" },
          ]}
        />
      ),
    },
  ];

export default function AdminAboutPage() {
  const hash = useSyncExternalStore(subscribe, getHash, getServerHash);
  const active = TABS.find((t) => t.id === hash) ?? TABS[0];

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">About us</h1>
          <p className="mt-1 text-sm text-gray-500">
            Edit each section of the About page. Pick a tab to get started.
          </p>
        </div>
        <a
          href="/about"
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          <ExternalLink className="h-4 w-4" />
          View page
        </a>
      </div>

      <div
        role="tablist"
        aria-label="About page sections"
        className="sticky top-0 z-20 -mx-4 mt-5 flex gap-1 overflow-x-auto border-b border-gray-200 bg-gray-50/95 px-4 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
      >
        {TABS.map((t) => {
          const isActive = t.id === active.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={isActive}
              aria-controls="about-panel"
              onClick={() => {
                window.location.hash = t.id;
              }}
              className={`-mb-px shrink-0 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                isActive
                  ? "border-[#0b5a32] text-[#0b5a32]"
                  : "border-transparent text-gray-500 hover:text-gray-900"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      <div
        key={active.id}
        role="tabpanel"
        id="about-panel"
        aria-labelledby={`tab-${active.id}`}
        className="mt-5 space-y-5"
      >
        <p className="text-sm text-gray-500">On the page: {active.hint}</p>
        {active.content}
      </div>
    </div>
  );
}
