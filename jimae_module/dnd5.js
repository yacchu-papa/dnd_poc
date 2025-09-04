;(function ($, window, document, undefined) {
    /**
     * @typedef {object} MouseEvent
     */
    /**
     * @typedef {object} TouchEvent
     */
    /**
     * @typedef {object} HTMLElement
     */
    /**
     * @typedef {Object} CoordinatesObject
     * @property {number} x X座標
     * @property {number} y Y座標
     */
    
    /**
     * @class DndStatus
     * @classdesc ドラッグ・アンド・ドロップ状況を管理
     */
    var DndStatus = (function() {
        /**
         * ドラッグ中か否かフラグ
         * @type {boolean}
         * @memberof DndStatus
         * @private
         */
        var isDragging;

        /**
         * ドラッグ中か否かフラグを返す
         * @memberof DndStatus
         * @return {boolean} isDraggingフラグ
         */
        var getIsDragging = function() {
            return isDragging;
        }

        /**
         * isDraggingフラグをドラッグ中にする
         * @memberof DndStatus
         */
        var setIsDraggingEnable = function() {
            isDragging = true;
        }

        /**
         * isDraggingフラグを非ドラッグにする
         * @memberof DndStatus
         */
        var setIsDraggingDisable = function() {
            isDragging = false;
        }

        /**
         * 初期化関数
         * @constructor
         * @memberof DndStatus
         * @private
         */
        var initialize = function() {
            isDragging = setIsDraggingDisable();
        }

        initialize();

        return {
            getIsDragging: getIsDragging,
            setIsDraggingEnable: setIsDraggingEnable,
            setIsDraggingDisable: setIsDraggingDisable
        }
    }());

    /**
     * @class PointerEvent
     * @classdesc デバイスごとに最適なポインターイベントを選定／管理
     */
    var PointerEvent = (function() {
        /**
         * dragStartイベントトリガー名
         * @type {string}
         * @memberof PointerEvent
         * @private
         */
        var start;

        /**
         * dragMoveイベントトリガー名
         * @type {string}
         * @memberof PointerEvent
         * @private
         */
        var move;

        /**
         * dragEndイベントトリガー名
         * @type {string}
         * @memberof PointerEvent
         * @private
         */
        var end;
        
        /**
         * 利用可能なポインターイベントを判定し、dragイベントトリガー名として登録
         * @memberof PointerEvent
         * @private
         */
        var registPointerEvent = function() {
            var ua = navigator.userAgent.toLowerCase();
            if (ua.indexOf('iphone') !== -1 || ua.indexOf('ipad') !== -1 || ua.indexOf('ipod') !== -1 || ua.indexOf('android') !== -1) {
                // touch系デバイス
                start = 'touchstart';
                move = 'touchmove';
                end = 'touchend';
            } else {
                // 非touch系デバイスならponterEventに対応しているかどうかで分岐
                start = window.PointerEvent ? 'pointerdown' : 'mousedown';
                move = window.PointerEvent ? 'pointermove' : 'mousemove';
                end = window.PointerEvent ? 'pointerup' : 'mouseup';
            }
        }

        /**
         * deviceに最適なdragStartイベントトリガー名を返す
         * @memberof PointerEvent
         * @return {string} dragStartイベントトリガー名
         */
        var getStart = function() {
            return start;
        }

        /**
         * deviceに最適なdragMoveイベントトリガー名を返す
         * @memberof PointerEvent
         * @return {string} dragMoveイベントトリガー名
         */
        var getMove = function() {
            return move;
        }

        /**
         * deviceに最適なdragEndイベントトリガー名を返す
         * @memberof PointerEvent
         * @return {string} dragEndイベントトリガー名
         */
        var getEnd = function() {
            return end;
        }

        /**
         * 初期化関数
         * @constructor
         * @memberof PointerEvent
         * @private
         */
        var initialize = function() {
            registPointerEvent();
        }

        initialize();

        return {
            getStart: getStart,
            getMove: getMove,
            getEnd: getEnd
        }
    }());

    // 各座標を管理するモジュール
    // deps: PointerEventモジュール
    /**
     * @class Coordinates
     * @classdesc 各座標を管理
     * @param {Object} pointer PointerEventモジュール
     */
    var Coordinates = (function(pointer) {
        /**
         * ポインターの現在座標
         * @type {CoordinatesObject}
         * @memberof Coordinates
         * @private
         */
        var pointerCoordinates;

        /**
         * draggable要素内での相対座標
         * @type {CoordinatesObject}
         * @memberof Coordinates
         * @private
         */
        var relativeCoordinates;

        /**
         * ドラッグ開始時点の座標
         * @type {CoordinatesObject}
         * @memberof Coordinates
         * @private
         */
        var startCoordinates;

        /**
         * ポインターのXY座標を返す
         * @memberof Coordinates
         * @return {CoordinatesObject} ポインター座標
         */
        var getPointerCoordinates = function() {
            return pointerCoordinates;
        }

        /**
         * draggable要素内での相対XY座標を返す
         * @memberof Coordinates
         * @return {CoordinatesObject} 相対座標
         */
        var getRelativeCoordinates = function() {
            return relativeCoordinates;
        }

        /**
         * ドラッグ開始時点のXY座標を返す
         * @memberof Coordinates
         * @return {CoordinatesObject} ポインター座標
         */
        var getStartCoordinates = function() {
            return startCoordinates;
        }

        /**
         * ポインターの絶対座標を更新
         * @memberof Coordinates
         * @param {MouseEvent|TouchEvent} e ポインターイベント
         */
        var updatePointerCoordinates = function(e) {
            if (pointer.getStart() === 'touchstart') {
                pointerCoordinates.x = e.originalEvent.touches[0].pageX ? e.originalEvent.touches[0].pageX : e.pageX;
                pointerCoordinates.y = e.originalEvent.touches[0].pageY ? e.originalEvent.touches[0].pageY : e.pageY;
            } else {
                pointerCoordinates.x = e.originalEvent.pageX ? e.originalEvent.pageX : e.pageX;
                pointerCoordinates.y = e.originalEvent.pageY ? e.originalEvent.pageY : e.pageY;
            }
        }

        /**
         * draggable要素内での相対座標を更新
         * @memberof Coordinates
         * @param {HTMLElement} draggableElement draggable要素
         */
        var updateRelativeCoordinates = function(draggableElement) {
            var rect = draggableElement.getBoundingClientRect();

            // スクロール量を考慮
            var scrollX = Math.round($(window).scrollLeft());
            var scrollY = Math.round($(window).scrollTop());
            if($("#movableMenu").hasClass("edgeLeft")) {
                relativeCoordinates.x = Math.round(pointerCoordinates.x - (rect.left + scrollX)) - 100;
            }else{
                relativeCoordinates.x = Math.round(pointerCoordinates.x - (rect.left + scrollX));
            }
            
            relativeCoordinates.y = Math.round(pointerCoordinates.y - (rect.top + scrollY));
        }

        /**
         * ドラッグ開始時点の座標を更新
         * @memberof Coordinates
         */
        var updateStartCoordinates = function() {
            if($("#movableMenu").hasClass("edgeLeft")) {
                startCoordinates.x = pointerCoordinates.x - 100;
            }else{
                startCoordinates.x = pointerCoordinates.x;
            }
            startCoordinates.y = pointerCoordinates.y;
        }

        /**
         * draggable要素のleft,top値を計算して座標を返却
         * @memberof Coordinates
         * @return {CoordinatesObject} ポインター座標
         */
        var getDraggableElementCoordinates = function() {
            var positionX = pointerCoordinates.x - relativeCoordinates.x;
            var contentsWidth = Math.max.apply( null, [window.innerWidth, document.body.clientWidth , document.body.scrollWidth, document.documentElement.scrollWidth, document.documentElement.clientWidth] );
            var maxX = contentsWidth - 200;
            if(positionX < 0) {
                positionX = 0;
            }else if(positionX > maxX){
                positionX = maxX;
            }

            var positionY = pointerCoordinates.y - relativeCoordinates.y;
            var contentsHeight = Math.max.apply( null, [window.innerHeight, document.body.clientHeight , document.body.scrollHeight, document.documentElement.scrollHeight, document.documentElement.clientHeight] );
            var maxY = contentsHeight - 200;
            if(positionY < 0) {
                positionY = 0;
            }else if(positionY > maxY){
                positionY = maxY;
            }

            return {
                x: positionX,
                y: positionY
            }
        }

        /**
         * クリックなのかドラッグなのか判定して返す
         * @memberof Coordinates
         * @return {boolean} クリックフラグ
         */
        var getPressFlag = function() {
            // 開始地点の座標と移動後の座標にほぼ差異がないならメニューを開く
            var sumStart = startCoordinates.x + startCoordinates.y;
            var sumCurrent = pointerCoordinates.x + pointerCoordinates.y;

            if(Math.abs(sumStart - sumCurrent) < 5) {
                return true;
            }

            return false;
        }

        /**
         * 初期化関数
         * @constructor
         * @memberof Coordinates
         * @private
         */
        var initialize = function() {
            // 現在のポインター座標
            pointerCoordinates = {x: 0, y: 0};

            // draggable要素の左上を0地点とした相対座標
            relativeCoordinates = {x: 0, y: 0};

            // drag開始時点のポインター座標
            startCoordinates = {x: 0, y: 0};
        }

        initialize();

        return {
            getPointerCoordinates: getPointerCoordinates,
            getRelativeCoordinates: getRelativeCoordinates,
            getStartCoordinates: getStartCoordinates,
            updatePointerCoordinates: updatePointerCoordinates,
            updateRelativeCoordinates: updateRelativeCoordinates,
            updateStartCoordinates: updateStartCoordinates,
            getDraggableElementCoordinates: getDraggableElementCoordinates,
            getPressFlag: getPressFlag
        }
        
    }(PointerEvent));

    $(function () {
        // メニュー要素
        var $movableMenu = $('#movableMenu');

        // ドラッグ中フラグを初期化
        DndStatus.setIsDraggingDisable();

        $movableMenu.on(PointerEvent.getStart(), function (e) {
            e.preventDefault();

            // ポインタ・相対座標更新
            Coordinates.updatePointerCoordinates(e);
            Coordinates.updateRelativeCoordinates(this);

            // 開始地点の座標を保存
            Coordinates.updateStartCoordinates();

            // ドラッグ開始
            DndStatus.setIsDraggingEnable();

            // ドラッグclass付与
            $movableMenu.addClass('is-dragging');
        });

        // draggable要素タッチ中は画面タッチスクロールを無効にする
        if(PointerEvent.getStart === 'touchstart') {
            // note: passiveオプションをfalseにしないとchrome54以降で効かなくなる
            document.addEventListener(PointerEvent.getMove(), function(e) {
                if (DndStatus.getIsDragging()) {
                    e.preventDefault();
                }
            }, {passive: false});
        }

        $(document).on(PointerEvent.getMove(), function (e) {
            if (DndStatus.getIsDragging()) {
                //e.preventDefault();
                $("#movableMenu").removeClass("edgeLeft")

                // ポインタ座標更新
                Coordinates.updatePointerCoordinates(e);

                // draggable要素の座標取得
                var menuCoordinates = Coordinates.getDraggableElementCoordinates();

                // メニュー要素の位置移動
                $movableMenu.css({
                    left: menuCoordinates.x,
                    top: menuCoordinates.y
                });
            }
        });

        $(document).on(PointerEvent.getEnd(), function (e) {
            if(DndStatus.getIsDragging() && Coordinates.getPressFlag()) {
                console.log('menu open');
            }
            if(DndStatus.getIsDragging()){
                $("#movableMenu").addClass("edgeLeft")
            }

            // ドラッグ終了
            DndStatus.setIsDraggingDisable();

            // ドラッグclass剥がす
            $movableMenu.removeClass('is-dragging');
        });
    });
}(jQuery, this, this.document));
