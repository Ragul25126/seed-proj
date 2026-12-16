'use client';

import React, { useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  createPersonAction,
  updatePersonAction,
  deletePersonAction,
  reorderPeopleAction,
  uploadPersonPhotoAction,
} from '../../actions';

export interface Person {
  id: string;
  slug: string | null;
  name: string;
  designation: string;
  department: string | null;
  photo: string | null;
  bio: string | null;
  linkedin: string | null;
  display_order: number;
  created_at: string;
}

interface PeopleAdminClientProps {
  initialPeople: Person[];
  tableMissing: boolean;
  loadError: string | null;
}

const emptyForm = {
  name: '',
  designation: '',
  department: '',
  photo: '',
  bio: '',
  linkedin: '',
  display_order: 1,
};

const inputClass =
  'w-full bg-[#070b13] border border-white/10 text-white text-sm rounded-sm px-3.5 py-2 focus:outline-none focus:border-gold';
const labelClass = 'block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1';

/**
 * A server action resolves to `undefined` when the request never reached it
 * (expired session redirected by middleware, or a stale page after a deploy /
 * dev-server restart). Turn that into a readable error instead of a crash.
 */
function ensureResponse<T>(res: T | undefined): T {
  if (res === undefined || res === null) {
    throw new Error(
      'The server did not return a result. Your session may have expired or the site was just updated — reload the page (and sign in again if asked), then retry.'
    );
  }
  return res;
}

function renumber(list: Person[]): Person[] {
  return list.map((p, idx) => ({ ...p, display_order: idx + 1 }));
}

export default function PeopleAdminClient({ initialPeople, tableMissing, loadError }: PeopleAdminClientProps) {
  const [people, setPeople] = useState<Person[]>(initialPeople);
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPerson, setEditingPerson] = useState<Person | null>(null);
  const [formData, setFormData] = useState(emptyForm);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isReordering, setIsReordering] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const resetForm = () => {
    setFormData({ ...emptyForm, display_order: people.length + 1 });
    setPhotoFile(null);
    setPhotoPreview(null);
    setEditingPerson(null);
    setErrorMsg(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const openAddModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const openEditModal = (p: Person) => {
    setEditingPerson(p);
    setFormData({
      name: p.name || '',
      designation: p.designation || '',
      department: p.department || '',
      photo: p.photo || '',
      bio: p.bio || '',
      linkedin: p.linkedin || '',
      display_order: p.display_order,
    });
    setPhotoFile(null);
    setPhotoPreview(p.photo || null);
    setErrorMsg(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (isLoading) return;
    setIsModalOpen(false);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (PNG, JPG, WEBP)');
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    setErrorMsg(null);
  };

  const removePhoto = () => {
    setPhotoFile(null);
    setPhotoPreview(null);
    setFormData(prev => ({ ...prev, photo: '' }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    let finalPhoto = formData.photo;

    if (photoFile) {
      setIsUploading(true);
      try {
        const uploadForm = new FormData();
        uploadForm.append('file', photoFile);
        const uploadRes = ensureResponse(await uploadPersonPhotoAction(uploadForm));
        if (uploadRes.error || !uploadRes.imageUrl) {
          setErrorMsg(`Photo upload failed: ${uploadRes.error || 'no URL returned'}`);
          setIsLoading(false);
          return;
        }
        finalPhoto = uploadRes.imageUrl;
      } catch (uploadErr: any) {
        setErrorMsg(`Photo upload error: ${uploadErr.message}`);
        setIsLoading(false);
        return;
      } finally {
        setIsUploading(false);
      }
    }

    const payload = { ...formData, photo: finalPhoto };
    const desired = Math.max(1, Math.floor(Number(payload.display_order) || 1));

    try {
      if (editingPerson) {
        const res = ensureResponse(await updatePersonAction(editingPerson.id, payload));
        if (res.error) {
          setErrorMsg(res.error);
          return;
        }
        setPeople(prev => {
          const others = prev.filter(p => p.id !== editingPerson.id);
          const updated: Person = {
            ...editingPerson,
            name: payload.name.trim(),
            designation: payload.designation.trim(),
            department: payload.department.trim() || null,
            photo: payload.photo.trim() || null,
            bio: payload.bio.trim() || null,
            linkedin: payload.linkedin.trim() || null,
          };
          others.splice(Math.min(desired, others.length + 1) - 1, 0, updated);
          return renumber(others);
        });
        setSuccessMsg(`${payload.name.trim()} updated. Changes are live on /people.`);
      } else {
        const res = ensureResponse(await createPersonAction(payload));
        if (!res.success || !res.personId) {
          setErrorMsg(res.error || 'Failed to create person');
          return;
        }
        setPeople(prev => {
          const list = [...prev];
          const created: Person = {
            id: res.personId!,
            slug: null,
            name: payload.name.trim(),
            designation: payload.designation.trim(),
            department: payload.department.trim() || null,
            photo: payload.photo.trim() || null,
            bio: payload.bio.trim() || null,
            linkedin: payload.linkedin.trim() || null,
            display_order: desired,
            created_at: new Date().toISOString(),
          };
          list.splice(Math.min(desired, list.length + 1) - 1, 0, created);
          return renumber(list);
        });
        setSuccessMsg(
          res.error ? `${payload.name.trim()} added. ${res.error}` : `${payload.name.trim()} added. Changes are live on /people.`
        );
      }
      setIsModalOpen(false);
      resetForm();
      // Re-sync server data (and the router cache) with what was just saved.
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (p: Person) => {
    if (!confirm(`Permanently remove "${p.name}" from the People page?`)) return;

    const previous = people;
    setPeople(prev => renumber(prev.filter(item => item.id !== p.id)));

    try {
      const res = ensureResponse(await deletePersonAction(p.id));
      if (res.error) {
        setPeople(previous);
        alert(`Delete failed: ${res.error}`);
      } else {
        router.refresh();
        setSuccessMsg(`${p.name} removed.`);
      }
    } catch (err: any) {
      setPeople(previous);
      alert(`Error deleting person: ${err.message}`);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= people.length || isReordering) return;

    const previous = people;
    const next = [...people];
    [next[index], next[target]] = [next[target], next[index]];
    const renumbered = renumber(next);
    setPeople(renumbered);
    setIsReordering(true);

    try {
      const res = ensureResponse(await reorderPeopleAction(renumbered.map(p => p.id)));
      if (res.error) {
        setPeople(previous);
        alert(`Reorder failed: ${res.error}`);
      } else {
        router.refresh();
      }
    } catch (err: any) {
      setPeople(previous);
      alert(`Error reordering: ${err.message}`);
    } finally {
      setIsReordering(false);
    }
  };

  const query = search.trim().toLowerCase();
  const filteredPeople = useMemo(
    () =>
      people
        .map((p, index) => ({ p, index }))
        .filter(
          ({ p }) =>
            !query ||
            p.name.toLowerCase().includes(query) ||
            p.designation.toLowerCase().includes(query) ||
            (p.department && p.department.toLowerCase().includes(query))
        ),
    [people, query]
  );

  if (tableMissing) {
    return (
      <div className="bg-[#0b0f19] border border-amber-500/40 p-6 rounded-sm space-y-3">
        <h2 className="text-xl font-sans font-bold text-white">People Management</h2>
        <p className="text-sm text-amber-300">
          The <code className="font-mono">people</code> table does not exist in Supabase yet.
        </p>
        <p className="text-xs text-slate-400 leading-relaxed">
          Open Supabase Dashboard → SQL Editor and run{' '}
          <code className="font-mono text-gold">supabase/migrations/20261209_create_people.sql</code>. It creates the
          table and imports all existing team members in their current order. Until then, the public People page keeps
          showing the built-in list from <code className="font-mono">src/data/people.ts</code>.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner & Action */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[#0b0f19] border border-white/10 p-6 rounded-sm">
        <div>
          <h2 className="text-xl font-sans font-bold text-white mb-1">People Management</h2>
          <p className="text-xs text-slate-400">
            Add, edit, reorder and remove team members shown on the public People page. Order here is the grid order.
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="bg-gold hover:bg-yellow-500 text-black text-xs font-bold uppercase tracking-wider py-3 px-6 rounded-sm transition-all duration-300 shrink-0 flex items-center gap-2 shadow-lg"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add New Person
        </button>
      </div>

      {/* Messages */}
      {loadError && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-xs p-4 rounded-sm">
          Could not load people from the database: {loadError}
        </div>
      )}
      {successMsg && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs p-4 rounded-sm flex justify-between items-center">
          <span>{successMsg}</span>
          <button onClick={() => setSuccessMsg(null)} className="font-bold">✕</button>
        </div>
      )}

      {/* Search Bar */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-[#0b0f19] border border-white/10 p-4 rounded-sm">
        <div className="flex gap-2 items-center">
          <span className="px-4 py-2 text-xs font-semibold uppercase tracking-wider rounded-sm bg-gold text-black">
            Total ({people.length})
          </span>
          <span className="px-4 py-2 text-xs font-semibold uppercase tracking-wider rounded-sm bg-white/5 text-slate-300">
            With Bio ({people.filter(p => p.bio).length})
          </span>
        </div>
        <div className="w-full md:w-72">
          <input
            type="text"
            placeholder="Search name, designation, department..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-[#070b13] border border-white/10 text-white text-xs rounded-sm px-3 py-2 focus:outline-none focus:border-gold"
          />
        </div>
      </div>

      {/* People Table */}
      <div className="bg-[#0b0f19] border border-white/10 rounded-sm overflow-hidden shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-white/10 bg-white/5 text-white/60 uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-4 font-semibold">Order</th>
                <th className="py-3.5 px-4 font-semibold">Photo</th>
                <th className="py-3.5 px-4 font-semibold">Name &amp; Designation</th>
                <th className="py-3.5 px-4 font-semibold">Profile</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredPeople.length > 0 ? (
                filteredPeople.map(({ p, index }) => (
                  <tr key={p.id} className="hover:bg-white/5 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span className="text-gold font-mono font-bold w-8">#{index + 1}</span>
                        <div className="flex flex-col">
                          <button
                            type="button"
                            onClick={() => handleMove(index, -1)}
                            disabled={index === 0 || isReordering}
                            title="Move up"
                            aria-label={`Move ${p.name} up`}
                            className="text-slate-400 hover:text-gold disabled:opacity-20 disabled:hover:text-slate-400 leading-none px-1"
                          >
                            ▲
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMove(index, 1)}
                            disabled={index === people.length - 1 || isReordering}
                            title="Move down"
                            aria-label={`Move ${p.name} down`}
                            className="text-slate-400 hover:text-gold disabled:opacity-20 disabled:hover:text-slate-400 leading-none px-1"
                          >
                            ▼
                          </button>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {p.photo ? (
                        <div className="relative w-12 h-16 rounded-sm overflow-hidden bg-slate-900 border border-white/10 flex-shrink-0">
                          <Image src={p.photo} alt={p.name} fill className="object-contain" unoptimized />
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-500 italic">No Photo</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {p.department && (
                        <span className="text-gold text-[10px] font-bold uppercase tracking-wider block">
                          {p.department}
                        </span>
                      )}
                      <div className="font-semibold text-white text-sm">{p.name}</div>
                      <div className="text-[11px] text-slate-400 uppercase tracking-wider mt-0.5">{p.designation}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1.5">
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full border ${
                            p.bio
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/40'
                              : 'bg-white/5 text-slate-500 border-white/10'
                          }`}
                        >
                          Bio
                        </span>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full border ${
                            p.linkedin
                              ? 'bg-sky-500/10 text-sky-400 border-sky-500/40'
                              : 'bg-white/5 text-slate-500 border-white/10'
                          }`}
                        >
                          LinkedIn
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right space-x-3 whitespace-nowrap">
                      <button
                        onClick={() => openEditModal(p)}
                        className="text-gold hover:text-yellow-400 font-semibold uppercase text-[11px]"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(p)}
                        className="text-red-400 hover:text-red-300 font-semibold uppercase text-[11px]"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400 font-light text-sm">
                    {people.length === 0 ? (
                      <div>
                        <p className="mb-2">No team members in the database.</p>
                        <button onClick={openAddModal} className="text-gold hover:underline text-xs uppercase font-bold">
                          + Add the first person
                        </button>
                      </div>
                    ) : (
                      'No people match your search.'
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Person Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-[#0b0f19] border border-white/15 rounded-sm max-w-3xl w-full p-6 md:p-8 space-y-6 shadow-2xl relative my-8 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="flex justify-between items-center border-b border-white/10 pb-4 sticky top-0 bg-[#0b0f19] z-10">
              <h3 className="text-lg font-sans font-bold text-white">
                {editingPerson ? `Edit ${editingPerson.name}` : 'Add New Person'}
              </h3>
              <button onClick={closeModal} className="text-slate-400 hover:text-white text-xl font-bold" aria-label="Close">
                ✕
              </button>
            </div>

            {errorMsg && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-xs p-3 rounded-sm">{errorMsg}</div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-4 bg-white/5 p-4 rounded-sm border border-white/5">
                <h4 className="text-xs font-bold text-gold uppercase tracking-widest border-b border-white/10 pb-2">
                  1. Profile Details
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Jane Doe"
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Designation *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Senior Electrical Engineer"
                      value={formData.designation}
                      onChange={e => setFormData({ ...formData, designation: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Department (optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. Management"
                      value={formData.department}
                      onChange={e => setFormData({ ...formData, department: e.target.value })}
                      className={inputClass}
                    />
                    <p className="text-[10px] text-slate-500 mt-1">Shown above the name in the profile pop-up.</p>
                  </div>
                  <div>
                    <label className={labelClass}>Display Order (position)</label>
                    <input
                      type="number"
                      min={1}
                      max={people.length + (editingPerson ? 0 : 1)}
                      value={formData.display_order}
                      onChange={e => setFormData({ ...formData, display_order: parseInt(e.target.value) || 1 })}
                      className={inputClass}
                    />
                    <p className="text-[10px] text-slate-500 mt-1">
                      1 = first in the grid. Others shift to make room. Leadership is 1–8.
                    </p>
                  </div>
                </div>
              </div>

              {/* Portrait */}
              <div className="space-y-2 bg-white/5 p-4 rounded-sm border border-white/5">
                <h4 className="text-xs font-bold text-gold uppercase tracking-widest border-b border-white/10 pb-2">
                  2. Portrait Photo
                </h4>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-[#070b13] p-4 rounded-sm border border-white/10">
                  <div className="relative w-32 aspect-[3/4] rounded-sm overflow-hidden bg-neutral-900/60 border border-gold/40 shrink-0 flex items-center justify-center text-center shadow-lg">
                    {photoPreview ? (
                      <Image src={photoPreview} alt="Portrait preview" fill className="object-contain" unoptimized />
                    ) : (
                      <div className="p-2 text-slate-500 text-[10px] flex flex-col items-center gap-1">
                        <svg className="w-8 h-8 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        <span>No Photo</span>
                      </div>
                    )}
                  </div>

                  <div className="flex-1 space-y-2 w-full">
                    <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-4 py-2.5 bg-gold hover:bg-yellow-500 text-black text-xs font-bold uppercase tracking-wider rounded-sm transition-colors flex items-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                        </svg>
                        {photoPreview ? 'Change Photo' : 'Upload Photo'}
                      </button>
                      {photoPreview && (
                        <button
                          type="button"
                          onClick={removePhoto}
                          className="px-3 py-2.5 bg-white/5 hover:bg-red-500/20 text-red-400 text-xs font-semibold rounded-sm transition-colors border border-white/10"
                        >
                          Remove Photo
                        </button>
                      )}
                    </div>
                    {photoFile && (
                      <p className="text-[10px] text-amber-300">New file selected — it uploads when you save.</p>
                    )}
                    <div className="pt-2">
                      <label className="block text-[10px] text-slate-400 uppercase font-semibold mb-1">
                        Or enter image path / URL manually:
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. /images/image copy 12.png"
                        value={formData.photo}
                        onChange={e => {
                          setPhotoFile(null);
                          if (fileInputRef.current) fileInputRef.current.value = '';
                          setFormData({ ...formData, photo: e.target.value });
                          setPhotoPreview(e.target.value || null);
                        }}
                        className="w-full bg-[#0b0f19] border border-white/10 text-white text-xs rounded-sm px-3 py-1.5 focus:outline-none focus:border-gold font-mono"
                      />
                      <p className="text-[10px] text-slate-500 mt-1">
                        Site paths under /public (e.g. /images/…) or uploaded image URLs.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bio & LinkedIn */}
              <div className="space-y-4 bg-white/5 p-4 rounded-sm border border-white/5">
                <h4 className="text-xs font-bold text-gold uppercase tracking-widest border-b border-white/10 pb-2">
                  3. Profile Pop-up (optional)
                </h4>
                <div>
                  <label className={labelClass}>Biography / Description</label>
                  <textarea
                    rows={6}
                    placeholder="Shown only in the click-to-open profile pop-up on /people."
                    value={formData.bio}
                    onChange={e => setFormData({ ...formData, bio: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>LinkedIn Profile URL</label>
                  <input
                    type="url"
                    placeholder="https://www.linkedin.com/in/username/"
                    value={formData.linkedin}
                    onChange={e => setFormData({ ...formData, linkedin: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-5 py-2.5 bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-bold uppercase tracking-wider rounded-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoading || isUploading}
                  className="px-6 py-2.5 bg-gold hover:bg-yellow-500 text-black text-xs font-bold uppercase tracking-wider rounded-sm transition-colors shadow-lg disabled:opacity-50 flex items-center gap-2"
                >
                  {isLoading || isUploading ? (
                    <>
                      <svg className="animate-spin w-4 h-4 text-black" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                      </svg>
                      <span>{isUploading ? 'Uploading Photo...' : 'Saving...'}</span>
                    </>
                  ) : editingPerson ? (
                    'Save Changes'
                  ) : (
                    'Add Person'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
