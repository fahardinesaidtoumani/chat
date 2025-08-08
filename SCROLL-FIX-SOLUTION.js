/**
 * Correction du problème de scroll vers le haut lors de la saisie
 * 
 * Problèmes détectés dans ChatWindow.tsx :
 * 1. Multiples timeouts de scrollToBottom() conflictuels
 * 2. Re-renders déclenchés par isTyping qui perturbent le scroll
 * 3. Scroll forcé même quand l'utilisateur a volontairement scrollé ailleurs
 * 4. Double méthode de scroll (scrollIntoView + scrollTop) qui se battent
 */

// NOUVEAU CODE OPTIMISÉ POUR ChatWindow.tsx

// ✅ Scroll intelligent qui préserve la position utilisateur
const scrollToBottom = useCallback(() => {
    if (!messagesEndRef.current || !messagesContainerRef.current) return;

    // Vérifier si l'utilisateur était proche du bas avant de scroller
    const wasNearBottom = isAtBottom();

    if (wasNearBottom) {
        // Une seule méthode de scroll, plus fiable
        messagesEndRef.current.scrollIntoView({
            behavior: 'smooth',
            block: 'end',
            inline: 'nearest'
        });
    }
}, []);

// ✅ Détection si l'utilisateur est en bas (plus précise)
const isAtBottom = useCallback(() => {
    if (!messagesContainerRef.current) return true;

    const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
    // Seuil plus strict : 50px au lieu de 100px
    return scrollHeight - scrollTop - clientHeight < 50;
}, []);

// ✅ Scroll uniquement pour les nouveaux messages reçus (pas envoyés)
useEffect(() => {
    if (conversationMessages.length > 0) {
        const lastMessage = conversationMessages[conversationMessages.length - 1];

        // Scroll SEULEMENT si :
        // 1. C'est un message d'un autre utilisateur
        // 2. C'est un message récent (moins de 3 secondes)
        // 3. L'utilisateur était en bas de la conversation
        const isRecentMessage = Date.now() - new Date(lastMessage.createdAt).getTime() < 3000;
        const isFromOtherUser = lastMessage.senderId !== user?.id;

        if (isRecentMessage && isFromOtherUser && isAtBottom()) {
            // UN SEUL timeout, délai raisonnable
            setTimeout(scrollToBottom, 100);
        }
    }
}, [conversationMessages, user?.id, scrollToBottom]); // Ajout de scrollToBottom dans deps

// ✅ Scroll lors du changement de conversation (UNE FOIS)
useEffect(() => {
    // Scroll immédiat vers le bas lors du changement de conversation
    const timer = setTimeout(scrollToBottom, 200);
    return () => clearTimeout(timer);
}, [conversationId, scrollToBottom]);

// ✅ Envoi de message SANS multiples timeouts
const handleSendMessage = useCallback(() => {
    if (!message.trim()) return;

    sendMessage(message.trim(), conversationId);
    setMessage('');
    setIsTyping(false);
    handleStopTyping();

    // UN SEUL scroll après envoi, plus direct
    setTimeout(scrollToBottom, 100);

    inputRef.current?.focus();
}, [message, conversationId, scrollToBottom]);

// ✅ Gestion de la saisie SANS scroll forcé
const handleInputChange = useCallback((value: string) => {
    setMessage(value);

    // Gérer l'état de frappe SANS déclencher de scroll
    const isCurrentlyTyping = value.trim().length > 0;

    // Optimisation : éviter les re-renders inutiles
    if (isTyping !== isCurrentlyTyping) {
        setIsTyping(isCurrentlyTyping);

        if (isCurrentlyTyping) {
            handleTyping();
        } else {
            handleStopTyping();
        }
    }
}, [isTyping, handleTyping, handleStopTyping]);

// ✅ Envoi d'image SANS multiples timeouts
const handleSendImage = useCallback((imageUrl: string, metadata: any) => {
    sendMessage(imageUrl, conversationId, undefined, 'IMAGE', metadata);

    // UN SEUL scroll après envoi d'image
    setTimeout(scrollToBottom, 100);
}, [conversationId, scrollToBottom]);
