"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
    ArrowLeft,
    Plus,
    Search,
    Edit3,
    Trash2,
    Save,
    X,
    FileText,
} from "lucide-react";

type Note = {
    id: number;
    title: string;
    content: string;
    createdAt: string;
    updatedAt: string;
};

export default function MyNotesPage() {
    const [notes, setNotes] = useState<Note[]>([]);
    const [search, setSearch] = useState("");
    const [showEditor, setShowEditor] = useState(false);

    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [editingId, setEditingId] = useState<number | null>(null);

    // Load notes
    useEffect(() => {
        const savedNotes = localStorage.getItem("mockmate_notes");

        if (savedNotes) {
            try {
                setNotes(JSON.parse(savedNotes));
            } catch {
                setNotes([]);
            }
        }
    }, []);

    // Save notes
    const saveNotes = (updatedNotes: Note[]) => {
        setNotes(updatedNotes);
        localStorage.setItem(
            "mockmate_notes",
            JSON.stringify(updatedNotes)
        );
    };

    // Open new note editor
    const handleNewNote = () => {
        setEditingId(null);
        setTitle("");
        setContent("");
        setShowEditor(true);
    };

    // Edit note
    const handleEdit = (note: Note) => {
        setEditingId(note.id);
        setTitle(note.title);
        setContent(note.content);
        setShowEditor(true);
    };

    // Save note
    const handleSave = () => {
        if (!title.trim() && !content.trim()) {
            return;
        }

        const now = new Date().toISOString();

        if (editingId !== null) {
            const updatedNotes = notes.map((note) =>
                note.id === editingId
                    ? {
                        ...note,
                        title: title.trim() || "Untitled Note",
                        content,
                        updatedAt: now,
                    }
                    : note
            );

            saveNotes(updatedNotes);
        } else {
            const newNote: Note = {
                id: Date.now(),
                title: title.trim() || "Untitled Note",
                content,
                createdAt: now,
                updatedAt: now,
            };

            saveNotes([newNote, ...notes]);
        }

        setTitle("");
        setContent("");
        setEditingId(null);
        setShowEditor(false);
    };

    // Delete note
    const handleDelete = (id: number) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this note?"
        );

        if (!confirmed) return;

        const updatedNotes = notes.filter(
            (note) => note.id !== id
        );

        saveNotes(updatedNotes);
    };

    // Cancel editor
    const handleCancel = () => {
        setTitle("");
        setContent("");
        setEditingId(null);
        setShowEditor(false);
    };

    // Search
    const filteredNotes = notes.filter((note) => {
        const query = search.toLowerCase();

        return (
            note.title.toLowerCase().includes(query) ||
            note.content.toLowerCase().includes(query)
        );
    });

    const formatDate = (date: string) => {
        return new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    };

    return (
        <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">

            {/* Header */}
            <header className="bg-[#0F172A] text-white border-b border-[#24324A]">
                <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">

                    <Link
                        href="/dashboard"
                        className="flex items-center gap-3 hover:opacity-80 transition"
                    >
                        <ArrowLeft className="w-5 h-5" />

                        <span className="font-semibold">
                            Back to Dashboard
                        </span>
                    </Link>

                    <div className="flex items-center gap-2">
                        <FileText className="w-5 h-5 text-[#8FA8C8]" />

                        <span className="font-bold">
                            My Notes
                        </span>
                    </div>
                </div>
            </header>

            {/* Main */}
            <main className="max-w-7xl mx-auto px-6 py-12">

                {/* Heading */}
                <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-8">

                    <div>
                        <p className="text-sm uppercase tracking-widest font-semibold text-[#64748B] mb-2">
                            My Space
                        </p>

                        <h1 className="text-4xl font-extrabold tracking-tight">
                            My Notes
                        </h1>

                        <p className="mt-3 text-[#64748B]">
                            Keep track of interview preparation,
                            ideas, and important reminders.
                        </p>
                    </div>

                    <button
                        onClick={handleNewNote}
                        className="
                            flex items-center justify-center gap-2
                            px-5 py-3
                            rounded-xl
                            bg-[#0F172A]
                            text-white
                            font-semibold
                            hover:bg-[#1E293B]
                            transition
                            shadow-sm
                        "
                    >
                        <Plus className="w-5 h-5" />
                        New Note
                    </button>
                </div>

                {/* Search */}
                <div className="relative mb-8">

                    <Search
                        className="
                            absolute
                            left-4
                            top-1/2
                            -translate-y-1/2
                            w-5 h-5
                            text-[#94A3B8]
                        "
                    />

                    <input
                        type="text"
                        placeholder="Search your notes..."
                        value={search}
                        onChange={(e) =>
                            setSearch(e.target.value)
                        }
                        className="
                            w-full
                            pl-12 pr-4
                            py-4
                            rounded-xl
                            border border-[#CBD5E1]
                            bg-white
                            outline-none
                            focus:border-[#64748B]
                            focus:ring-2
                            focus:ring-[#E2E8F0]
                        "
                    />
                </div>

                {/* Editor */}
                {showEditor && (
                    <div
                        className="
                            bg-white
                            border border-[#CBD5E1]
                            rounded-2xl
                            p-6
                            mb-8
                            shadow-sm
                        "
                    >
                        <div className="flex items-center justify-between mb-6">

                            <h2 className="text-xl font-bold">
                                {editingId !== null
                                    ? "Edit Note"
                                    : "Create New Note"}
                            </h2>

                            <button
                                onClick={handleCancel}
                                className="
                                    p-2
                                    rounded-lg
                                    hover:bg-[#F1F5F9]
                                    transition
                                "
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <input
                            type="text"
                            placeholder="Note title"
                            value={title}
                            onChange={(e) =>
                                setTitle(e.target.value)
                            }
                            className="
                                w-full
                                px-4 py-3
                                mb-4
                                rounded-xl
                                border border-[#CBD5E1]
                                outline-none
                                focus:border-[#64748B]
                                font-semibold
                            "
                        />

                        <textarea
                            placeholder="Write your note here..."
                            value={content}
                            onChange={(e) =>
                                setContent(e.target.value)
                            }
                            rows={8}
                            className="
                                w-full
                                px-4 py-3
                                rounded-xl
                                border border-[#CBD5E1]
                                outline-none
                                focus:border-[#64748B]
                                resize-y
                            "
                        />

                        <div className="flex justify-end gap-3 mt-5">

                            <button
                                onClick={handleCancel}
                                className="
                                    px-5 py-2.5
                                    rounded-xl
                                    border border-[#CBD5E1]
                                    font-semibold
                                    hover:bg-[#F8FAFC]
                                    transition
                                "
                            >
                                Cancel
                            </button>

                            <button
                                onClick={handleSave}
                                className="
                                    flex items-center gap-2
                                    px-5 py-2.5
                                    rounded-xl
                                    bg-[#0F172A]
                                    text-white
                                    font-semibold
                                    hover:bg-[#1E293B]
                                    transition
                                "
                            >
                                <Save className="w-4 h-4" />
                                Save Note
                            </button>

                        </div>
                    </div>
                )}

                {/* Notes */}
                {filteredNotes.length === 0 ? (

                    <div
                        className="
                            bg-white
                            border border-[#E2E8F0]
                            rounded-2xl
                            py-20
                            text-center
                        "
                    >
                        <div
                            className="
                                w-16 h-16
                                mx-auto
                                mb-5
                                rounded-2xl
                                bg-[#F1F5F9]
                                flex items-center justify-center
                            "
                        >
                            <FileText className="w-7 h-7 text-[#64748B]" />
                        </div>

                        <h2 className="text-xl font-bold mb-2">
                            {search
                                ? "No notes found"
                                : "No notes yet"}
                        </h2>

                        <p className="text-[#64748B] mb-6">
                            {search
                                ? "Try a different search."
                                : "Create your first note to get started."}
                        </p>

                        {!search && (
                            <button
                                onClick={handleNewNote}
                                className="
                                    inline-flex
                                    items-center
                                    gap-2
                                    px-5 py-3
                                    rounded-xl
                                    bg-[#0F172A]
                                    text-white
                                    font-semibold
                                    hover:bg-[#1E293B]
                                    transition
                                "
                            >
                                <Plus className="w-5 h-5" />
                                Create Note
                            </button>
                        )}
                    </div>

                ) : (

                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">

                        {filteredNotes.map((note) => (

                            <div
                                key={note.id}
                                className="
                                    bg-white
                                    border border-[#E2E8F0]
                                    rounded-2xl
                                    p-6
                                    shadow-sm
                                    hover:shadow-md
                                    transition
                                "
                            >

                                <div className="flex items-start justify-between gap-4 mb-4">

                                    <h2 className="text-lg font-bold break-words">
                                        {note.title}
                                    </h2>

                                    <div className="flex items-center gap-1 shrink-0">

                                        <button
                                            onClick={() =>
                                                handleEdit(note)
                                            }
                                            className="
                                                p-2
                                                rounded-lg
                                                text-[#64748B]
                                                hover:bg-[#F1F5F9]
                                                hover:text-[#0F172A]
                                                transition
                                            "
                                            title="Edit note"
                                        >
                                            <Edit3 className="w-4 h-4" />
                                        </button>

                                        <button
                                            onClick={() =>
                                                handleDelete(note.id)
                                            }
                                            className="
                                                p-2
                                                rounded-lg
                                                text-[#64748B]
                                                hover:bg-red-50
                                                hover:text-red-600
                                                transition
                                            "
                                            title="Delete note"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>

                                    </div>
                                </div>

                                <p
                                    className="
                                        text-[#64748B]
                                        text-sm
                                        leading-6
                                        whitespace-pre-wrap
                                        break-words
                                        min-h-[100px]
                                    "
                                >
                                    {note.content}
                                </p>

                                <div className="mt-6 pt-4 border-t border-[#E2E8F0]">

                                    <p className="text-xs text-[#94A3B8]">
                                        Updated{" "}
                                        {formatDate(note.updatedAt)}
                                    </p>

                                </div>

                            </div>

                        ))}

                    </div>
                )}

            </main>
        </div>
    );
}