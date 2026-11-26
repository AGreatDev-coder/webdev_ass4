const Note = require('../models/Note');
const appEvents = require('../utils/eventEmitter');

// @desc    Create a new note
// @route   POST /api/notes
// @access  Private
exports.createNote = async (req, res) => {
  try {
    const { title, content } = req.body;

    if (!title || !content) {
      return res.status(400).json({ message: 'Please provide both title and content' });
    }

    const note = await Note.create({
      title,
      content,
      owner: req.user.id
    });

    // Trigger event-driven architecture event
    appEvents.emit('note:created', note);

    // Response matching exact format from Fig 2
    return res.status(201).json({
      _id: note._id.toString(),
      title: note.title,
      content: note.content,
      owner: note.owner.toString(),
      createdAt: note.createdAt.toISOString(),
      updatedAt: note.updatedAt.toISOString()
    });
  } catch (error) {
    console.error('Create note error:', error);
    return res.status(500).json({ message: 'Server error creating note', error: error.message });
  }
};

// @desc    Get all notes for authenticated user
// @route   GET /api/notes
// @access  Private
exports.getNotes = async (req, res) => {
  try {
    const notes = await Note.find({ owner: req.user.id }).sort({ createdAt: 1 });

    // Format output matching exact structure in Fig 2
    const formattedNotes = notes.map((note) => ({
      _id: note._id.toString(),
      title: note.title,
      content: note.content,
      owner: note.owner.toString(),
      createdAt: note.createdAt.toISOString(),
      updatedAt: note.updatedAt.toISOString()
    }));

    return res.status(200).json(formattedNotes);
  } catch (error) {
    console.error('Get notes error:', error);
    return res.status(500).json({ message: 'Server error fetching notes', error: error.message });
  }
};

// @desc    Get single note by ID
// @route   GET /api/notes/:id
// @access  Private
exports.getNoteById = async (req, res) => {
  try {
    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    // Verify ownership or admin privileges
    if (note.owner.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied: you do not own this note' });
    }

    return res.status(200).json({
      _id: note._id.toString(),
      title: note.title,
      content: note.content,
      owner: note.owner.toString(),
      createdAt: note.createdAt.toISOString(),
      updatedAt: note.updatedAt.toISOString()
    });
  } catch (error) {
    return res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Update a note
// @route   PUT /api/notes/:id
// @access  Private
exports.updateNote = async (req, res) => {
  try {
    const { title, content } = req.body;
    let note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    // Verify ownership or admin
    if (note.owner.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied: you do not own this note' });
    }

    if (title !== undefined) note.title = title;
    if (content !== undefined) note.content = content;

    const updatedNote = await note.save();

    // Trigger event-driven architecture event
    appEvents.emit('note:updated', updatedNote);

    return res.status(200).json({
      _id: updatedNote._id.toString(),
      title: updatedNote.title,
      content: updatedNote.content,
      owner: updatedNote.owner.toString(),
      createdAt: updatedNote.createdAt.toISOString(),
      updatedAt: updatedNote.updatedAt.toISOString()
    });
  } catch (error) {
    return res.status(500).json({ message: 'Server error updating note', error: error.message });
  }
};

// @desc    Delete a note
// @route   DELETE /api/notes/:id
// @access  Private
exports.deleteNote = async (req, res) => {
  try {
    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    // Verify ownership or admin
    if (note.owner.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied: you do not own this note' });
    }

    await note.deleteOne();

    // Trigger event-driven architecture event
    appEvents.emit('note:deleted', { noteId: req.params.id, userId: req.user.id });

    return res.status(200).json({ message: 'Note deleted successfully' });
  } catch (error) {
    return res.status(500).json({ message: 'Server error deleting note', error: error.message });
  }
};
